import { useState, useEffect, useRef, ReactNode, useCallback } from "react";
import {
  Affix,
  Modal,
  Notification,
  Stack,
  Group,
  Button,
  Text,
} from "@mantine/core";
import { IconCheck, IconX } from "@tabler/icons-react";
import { REALTIME_SUBSCRIBE_STATES } from "@supabase/supabase-js";
import { SoundChoices } from "./NotificationsSection";
import { NewFeed, NewFeedItem } from "@/app/fetchFeed";
import BoardState, { BoardStateParams } from "@/app/match/[id]/BoardState";
import persistEvents from "./persistEvents";
import refetchFeed from "./refetchFeed";
import useIsEnded from "./useIsEnded";
import getSupabaseClient, {
  FEED_EVENT,
  FeedBroadcastPayload,
  getFeedTopic,
} from "./getSupabaseClient";

const CONNECT_TIMEOUT_MS = 10000;
const RECONNECTED_DISPLAY_MS = 2500;

type ConnectionStatus =
  | { type: "not_connected"; reason: string }
  | { type: "reconnecting"; reason: string }
  | { type: "reconnected" }
  | { type: "refetch_failed" };

type Props = {
  gameId: number;
  initialFeed: NewFeed;
  boardStateParams: BoardStateParams;
  userId: null | number;
  playAudio: (soundType: keyof SoundChoices) => void;
  token: string | null;
  isPlay: boolean;
  initialDuration: number;
};

type Response = {
  feed: NewFeed;
  reconnectModal: null | undefined | ReactNode;
  sendEvents:
    null | ((newEvents: ReadonlyArray<NewFeedItem>) => Promise<boolean>);
};

export default function useSupabaseBingosyncSocket({
  gameId,
  initialFeed,
  boardStateParams,
  userId,
  playAudio,
  token,
  isPlay,
  initialDuration,
}: Props): Response {
  const supabase = getSupabaseClient();
  const [feed, setFeed] = useState(initialFeed);
  const isEnded = useIsEnded(feed);
  // used to ensure that broadcasts from this tab are ignored
  const [senderId] = useState(() => crypto.randomUUID());
  const [status, setStatus] = useState<null | ConnectionStatus>(null);
  const [hasSaveError, setHasSaveError] = useState(false);

  const playAudioRef = useRef(playAudio);
  // eslint-disable-next-line react-hooks/refs
  playAudioRef.current = playAudio;
  const feedRef = useRef(feed);
  // eslint-disable-next-line react-hooks/refs
  feedRef.current = feed;

  const addItems = useCallback((newItems: ReadonlyArray<NewFeedItem>) => {
    setFeed((prevFeed: NewFeed) => {
      const newFeed = [...prevFeed, ...newItems];
      newFeed.sort((a, b) => a.time - b.time);
      return newFeed;
    });
  }, []);

  const onMessage = useCallback(
    (newItem: NewFeedItem, boardState: BoardState) => {
      // failed marks, like marking a square another team already has in
      // lockout, don't change the board
      const isChangedMark = boardState.apply(newItem);
      if (newItem.type === "player_order") {
        return;
      }
      if (newItem.userId === userId) {
        return;
      }
      if (newItem.type === "color_mark") {
        if (isChangedMark) {
          playAudioRef.current("square");
        }
      } else if (
        newItem.type === "chat" &&
        (!isPlay ||
          newItem.visibleToPlayers == null ||
          (userId != null && newItem.visibleToPlayers.includes(userId)))
      ) {
        playAudioRef.current("chat");
      } else if (newItem.type === "timer_event" && newItem.event === "pause") {
        playAudioRef.current("pause");
      }
    },
    [userId, isPlay],
  );

  useEffect(() => {
    if (isEnded) {
      return;
    }
    // removing the channel on cleanup reports CLOSED, which isn't a failure
    let isCleanedUp = false;
    let hasConnected = false;
    let isDisconnected = false;

    const onFailure = (reason: string) => {
      if (isCleanedUp || isDisconnected) {
        return;
      }
      isDisconnected = true;
      setStatus({
        type: hasConnected ? "reconnecting" : "not_connected",
        reason,
      });
    };

    const connectTimer = setTimeout(() => {
      if (!hasConnected) {
        onFailure(`Not connected after ${CONNECT_TIMEOUT_MS / 1000}s`);
      }
    }, CONNECT_TIMEOUT_MS);

    const receiveItems = (items: ReadonlyArray<NewFeedItem>) => {
      if (items.length === 0) {
        return;
      }
      const boardState = BoardState.fromFeed(
        feedRef.current,
        boardStateParams,
        initialDuration,
      );
      addItems(items);
      items.forEach((item) => onMessage(item, boardState));
    };

    const catchUp = async () => {
      try {
        const fetchedFeed = await refetchFeed(gameId, isPlay);
        if (isCleanedUp) {
          return;
        }
        receiveItems(getMissedItems(feedRef.current, fetchedFeed));
        if (!isDisconnected) {
          // stay hidden if the user dismissed the reconnecting message
          setStatus((prev) =>
            prev?.type === "reconnecting" ? { type: "reconnected" } : prev,
          );
        }
      } catch (error) {
        console.error("[supabase] failed to refetch feed", error);
        if (!isCleanedUp) {
          setStatus({ type: "refetch_failed" });
        }
      }
    };

    const newChannel = supabase.channel(getFeedTopic(gameId), {
      config: { private: true },
    });

    newChannel
      .on(
        "broadcast",
        { event: FEED_EVENT },
        (message: { payload: FeedBroadcastPayload }) => {
          const { senderId: itemsSenderId, items } = message.payload;
          if (itemsSenderId === senderId) {
            return;
          }
          receiveItems(items);
        },
      )
      .subscribe((status, error) => {
        console.info("[supabase]", new Date().toISOString(), status, error);
        if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) {
          const isReconnect = hasConnected;
          hasConnected = true;
          isDisconnected = false;
          clearTimeout(connectTimer);
          if (isReconnect) {
            catchUp();
          }
          return;
        }
        onFailure(
          error?.message != null && error.message !== ""
            ? `${status}: ${error.message}`
            : status,
        );
      });

    return () => {
      isCleanedUp = true;
      clearTimeout(connectTimer);
      supabase.removeChannel(newChannel);
    };
  }, [
    gameId,
    supabase,
    addItems,
    onMessage,
    senderId,
    isEnded,
    boardStateParams,
    isPlay,
    initialDuration,
  ]);

  useEffect(() => {
    if (status?.type !== "reconnected") {
      return;
    }
    const timer = setTimeout(() => setStatus(null), RECONNECTED_DISPLAY_MS);
    return () => clearTimeout(timer);
  }, [status]);

  const sendEvents = useCallback(
    async (events: ReadonlyArray<NewFeedItem>): Promise<boolean> => {
      if (token == null) {
        return false;
      }
      addItems(events);
      try {
        await persistEvents(gameId, token, events, senderId);
      } catch (error) {
        // undo the optimistic update, since the events weren't saved
        setFeed((prevFeed) =>
          prevFeed.filter((item) => !events.includes(item)),
        );
        setHasSaveError(true);
        throw error;
      }
      return true;
    },
    [addItems, gameId, token, senderId],
  );

  const connectionWarning =
    status == null ? null : status.type === "not_connected" ? (
      <Modal
        fullScreen={false}
        centered={true}
        onClose={() => setStatus(null)}
        opened={true}
        title="Could not connect"
      >
        <Stack>
          <span>
            Failed to connect to live updates! Please refresh your page.
          </span>
          <Text size="sm" c="dimmed">
            Reason: {status.reason}
          </Text>
          <Group justify="end">
            <Button onClick={() => setStatus(null)}>Ignore</Button>
            <Button
              color="green"
              onClick={() => {
                window.location.reload();
              }}
            >
              Refresh
            </Button>
          </Group>
        </Stack>
      </Modal>
    ) : (
      <Affix
        position={{ bottom: 16, left: 16, right: 16 }}
        style={{ pointerEvents: "none" }}
      >
        <Notification
          color={status.type === "reconnected" ? "green" : "red"}
          icon={
            status.type === "reconnected" ? (
              <IconCheck size={20} />
            ) : (
              <IconX size={20} />
            )
          }
          title={
            status.type === "reconnecting"
              ? "Reconnecting to live updates..."
              : status.type === "reconnected"
                ? "Reconnected"
                : "Could not load missed updates"
          }
          withCloseButton={true}
          onClose={() => setStatus(null)}
          maw={500}
          mx="auto"
          style={{ pointerEvents: "auto" }}
        >
          {status.type === "reconnecting" && (
            <Text size="xs" c="dimmed">
              Reason: {status.reason}
            </Text>
          )}
          {status.type === "refetch_failed" && (
            <Group justify="space-between">
              <span>You may have missed changes from other people.</span>
              <Button
                size="xs"
                onClick={() => {
                  window.location.reload();
                }}
              >
                Refresh
              </Button>
            </Group>
          )}
        </Notification>
      </Affix>
    );

  return {
    feed,
    sendEvents: token != null ? sendEvents : null,
    reconnectModal: (
      <>
        {connectionWarning}
        {hasSaveError && (
          <Modal
            fullScreen={false}
            centered={true}
            onClose={() => setHasSaveError(false)}
            opened={true}
            title="Could not save your change"
          >
            <Stack>
              <span>
                Your change failed to save. If this keeps happening, please
                refresh your page.
              </span>
              <Group justify="end">
                <Button onClick={() => setHasSaveError(false)}>Dismiss</Button>
                <Button
                  color="green"
                  onClick={() => {
                    window.location.reload();
                  }}
                >
                  Refresh
                </Button>
              </Group>
            </Stack>
          </Modal>
        )}
      </>
    ),
  };
}

// find any items which don't already appear in the feed
// comparisons are a bit hacky
function getMissedItems(
  feed: NewFeed,
  fetchedFeed: NewFeed,
): ReadonlyArray<NewFeedItem> {
  const unmatched = [...feed];
  return fetchedFeed.filter((item) => {
    const index = unmatched.findIndex(
      (other) =>
        other.type === item.type &&
        getUserId(other) === getUserId(item) &&
        Math.abs(other.time - item.time) < 1e-6,
    );
    if (index === -1) {
      return true;
    }
    unmatched.splice(index, 1);
    return false;
  });
}

function getUserId(item: NewFeedItem): null | number {
  return "userId" in item ? item.userId : null;
}
