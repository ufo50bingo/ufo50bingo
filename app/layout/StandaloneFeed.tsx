import { ScrollArea } from "@mantine/core";
import { useLayoutEffect, useMemo, useRef } from "react";
import type { NewFeed } from "../fetchFeed";
import { getFontFamily } from "../font/getFontClassname";
import type { BoardStateParams } from "../match/[id]/BoardState";
import FeedBuilder from "../room/[id]/common/FeedBuilder";
import FeedEntry from "../room/[id]/common/FeedEntry";
import type { GenericMember } from "../room/[id]/common/useMembers";
import type { LayoutFeed } from "./widgetTypes";

type Props = {
  widget: LayoutFeed;
  feed: NewFeed;
  boardStateParams: BoardStateParams;
  squareNames: ReadonlyArray<string>;
  members: ReadonlyMap<number, GenericMember>;
};

export default function StandaloneFeed({
  widget,
  feed,
  boardStateParams,
  squareNames,
  members,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { hiddenEventTypes } = widget;
  const entries = useMemo(
    () =>
      FeedBuilder.getDisplayedFeed(boardStateParams, squareNames, feed).filter(
        (entry) => !hiddenEventTypes.includes(entry.type),
      ),
    [boardStateParams, squareNames, feed, hiddenEventTypes],
  );

  useLayoutEffect(() => {
    if (scrollRef.current != null) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries.length]);

  return (
    <ScrollArea
      type="never"
      viewportRef={scrollRef}
      style={{
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        border: `${widget.borderWidth}px solid ${widget.borderColor}`,
        backgroundColor: widget.backgroundColor,
        fontFamily: getFontFamily(widget.font) ?? undefined,
        fontSize: widget.defaultSize,
      }}
    >
      <div style={{ padding: 12 }}>
        {entries.map((entry, index) => (
          <div key={index}>
            <FeedEntry entry={entry} members={members} />
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
