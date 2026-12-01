import { FeedEndGame, NewFeedItem } from "@/app/fetchFeed";
import { Popover } from "@mantine/core";
import { ReactNode } from "react";
import EndMatchConfirmation from "./EndMatchConfirmation";
import { useServerOffsetContext } from "../ServerOffsetContext";

type Props = {
  button: ReactNode;
  isCast: boolean;
  hasCasters: boolean;
  userId: number;
  sendEvents: (newEvents: ReadonlyArray<NewFeedItem>) => Promise<boolean>;
};

export default function EndMatchPopover({
  button,
  isCast,
  hasCasters,
  userId,
  sendEvents,
}: Props) {
  const { getServerMsFromClientMs } = useServerOffsetContext();
  const position = isCast ? "bottom-start" : "bottom-end";
  return (
    <Popover
      key="not_started"
      width={320}
      position={position}
      withArrow
      shadow="md"
    >
      <Popover.Target>{button}</Popover.Target>
      <Popover.Dropdown>
        <EndMatchConfirmation
          showCasterWarning={!isCast && hasCasters}
          onEnd={async () => {
            const endEvent: FeedEndGame = {
              type: "end_game",
              userId,
              time: getServerMsFromClientMs(Date.now()) / 1000,
            };
            await sendEvents([endEvent]);
          }}
        />
      </Popover.Dropdown>
    </Popover>
  );
}
