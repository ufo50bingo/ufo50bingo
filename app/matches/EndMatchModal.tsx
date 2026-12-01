"use client";

import { Modal } from "@mantine/core";
import { authClient } from "../authClient";
import type { NewFeed } from "../fetchFeed";
import EndMatchConfirmation from "../room/[id]/common/EndMatchConfirmation";
import useIsEnded from "../room/[id]/common/useIsEnded";
import useMembers from "../room/[id]/common/useMembers";
import endMatch from "./endMatch";

type Props = {
  gameId: number;
  feed: NewFeed;
  isMobile: boolean;
  onClose: () => void;
};

export default function EndMatchModal({
  gameId,
  feed,
  isMobile,
  onClose,
}: Props) {
  const userId = useUserId();
  const { players, casters } = useMembers(feed);
  return (
    <Modal
      fullScreen={isMobile}
      centered={true}
      onClose={onClose}
      opened={true}
      title="End Match"
    >
      <EndMatchConfirmation
        showCasterWarning={
          casters.length > 0 &&
          players.some((player) => player.userId === userId)
        }
        onEnd={async () => {
          try {
            await endMatch(gameId);
          } finally {
            onClose();
          }
        }}
      />
    </Modal>
  );
}

export function useCanEndMatch(feed: NewFeed): boolean {
  const { data: session } = authClient.useSession();
  const userId = useUserId();
  const { allMembers } = useMembers(feed);
  const isEnded = useIsEnded(feed);
  return (
    !isEnded &&
    ((userId != null && allMembers.has(userId)) ||
      session?.user.isAdmin === true)
  );
}

function useUserId(): null | number {
  const { data: session } = authClient.useSession();
  const userIdStr = session?.user.id;
  return userIdStr != null ? Number(userIdStr) : null;
}
