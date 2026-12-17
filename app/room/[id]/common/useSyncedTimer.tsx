import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerOffsetContext } from "../ServerOffsetContext";
import { SoundChoices } from "./NotificationsSection";
import useLocalNumber from "@/app/localStorage/useLocalNumber";
import { NewFeed } from "@/app/fetchFeed";
import { GenericMember } from "./useMembers";
import { MatchClock } from "@/app/match/[id]/MatchClock";
export type SyncedTimerEventName = "set_duration" | "pause" | "start";

type Input = {
  gameId: number;
  feed: NewFeed;
  playAudio: (soundType: keyof SoundChoices) => void;
  isCast: boolean;
  members: ReadonlyMap<number, GenericMember>;
  initialDuration: number;
};

interface TimerStateBase {
  accumulatedDuration: number;
}

interface NotRunningBase extends TimerStateBase {
  isForceRevealed: boolean;
}

interface Countdown extends NotRunningBase {
  type: "countdown";
  endTime: number;
  wasPaused: boolean;
}

interface Paused extends NotRunningBase {
  type: "paused";
  pauseRequester: null | undefined | string;
}

interface NotStarted extends NotRunningBase {
  type: "not_started";
}

interface Running extends TimerStateBase {
  type: "running";
  startTime: number;
}

export type SyncedTimerState = Running | Paused | NotStarted | Countdown;

type Return = {
  timerState: SyncedTimerState;
  forceReveal: () => void;
};

export default function useSyncedTimer({
  gameId,
  feed,
  members,
  initialDuration,
}: Input): Return {
  const [lastForceReveal, setLastForceReveal] = useLocalNumber({
    key: `last-force-reveal-${gameId}`,
    defaultValue: 0,
  });

  const forceReveal = useCallback(async () => {
    setLastForceReveal(Date.now());
  }, [setLastForceReveal]);

  const { getClientMsFromServerMs } = useServerOffsetContext();

  const [now, setNow] = useState(() => Date.now());

  const timerState = useMemo<SyncedTimerState>(() => {
    const clock = new MatchClock(initialDuration);
    let pauseRequester: null | undefined | string = null;
    let lastPauseTime: null | number = null;

    for (const item of feed) {
      if (clock.endTime != null) {
        break;
      }
      clock.apply(item);
      if (item.type === "timer_event" && item.event === "pause") {
        const member = members.get(item.userId);
        pauseRequester =
          member?.overrideName ?? member?.name ?? String(item.userId);
        lastPauseTime = item.time * 1000;
      }
    }
    const accumulatedDuration = clock.accumulated * 1000;
    const curStartTime =
      clock.runningSince != null ? clock.runningSince * 1000 : null;
    const hasStarted = clock.hasStarted;
    const isEnded = clock.endTime != null;
    const isForceRevealed =
      isEnded ||
      (lastForceReveal > 0 &&
        (lastPauseTime == null ||
          getClientMsFromServerMs(lastPauseTime) < lastForceReveal));
    return curStartTime == null
      ? {
          type: hasStarted ? "paused" : "not_started",
          accumulatedDuration,
          pauseRequester: hasStarted && !isEnded ? pauseRequester : undefined,
          isForceRevealed,
        }
      : // eslint-disable-next-line react-hooks/purity
        getClientMsFromServerMs(curStartTime) < Date.now()
        ? {
            type: "running",
            startTime: getClientMsFromServerMs(curStartTime),
            accumulatedDuration,
            isForceRevealed,
          }
        : {
            type: "countdown",
            endTime: getClientMsFromServerMs(curStartTime),
            accumulatedDuration,
            isForceRevealed,
            wasPaused: lastPauseTime != null,
          };
    // including `now` to force it to re-run to change from countdown to running
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feed, members, getClientMsFromServerMs, lastForceReveal, now]);

  useEffect(() => {
    if (timerState.type !== "countdown") {
      return;
    }

    const delay = timerState.endTime - Date.now();

    const timeoutId = setTimeout(
      async () => {
        setNow(Date.now());
      },
      Math.max(delay, 0),
    );

    return () => clearTimeout(timeoutId);
  }, [timerState]);

  return {
    timerState,
    forceReveal,
  };
}
