import { ScrollArea } from "@mantine/core";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { NewFeed } from "../fetchFeed";
import { getFontFamily } from "../font/getFontClassname";
import type { BoardStateParams } from "../match/[id]/BoardState";
import FeedBuilder from "../room/[id]/common/FeedBuilder";
import FeedEntry from "../room/[id]/common/FeedEntry";
import { useServerOffsetContext } from "../room/[id]/ServerOffsetContext";
import type { GenericMember } from "../room/[id]/common/useMembers";
import type { LayoutFeed } from "./widgetTypes";

type Props = {
  widget: LayoutFeed;
  feed: NewFeed;
  boardStateParams: BoardStateParams;
  squareNames: ReadonlyArray<string>;
  members: ReadonlyMap<number, GenericMember>;
  initialDuration: number;
};

export default function StandaloneFeed({
  widget,
  feed,
  boardStateParams,
  squareNames,
  members,
  initialDuration,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isRelative = widget.timeFormat === "relative";
  const { getServerMsFromClientMs } = useServerOffsetContext();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isRelative) {
      return;
    }
    const interval = setInterval(() => setNowMs(Date.now()), 100);
    return () => clearInterval(interval);
  }, [isRelative]);
  const { hiddenEventTypes } = widget;
  const entries = useMemo(
    () =>
      FeedBuilder.getDisplayedFeed(
        boardStateParams,
        squareNames,
        feed,
        initialDuration,
      ).filter((entry) => !hiddenEventTypes.includes(entry.type)),
    [boardStateParams, squareNames, feed, hiddenEventTypes, initialDuration],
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
            <FeedEntry
              entry={entry}
              members={members}
              now={isRelative ? getServerMsFromClientMs(nowMs) / 1000 : null}
            />
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
