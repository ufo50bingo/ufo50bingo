import { useMemo } from "react";
import type { BingosyncColor } from "./color";
import type { FeedColorMark } from "./fetchFeed";
import useBoardState from "./match/[id]/useBoardState";
import useBoardView from "./match/[id]/useBoardView";
import type { BoardView } from "./match/[id]/useBoardView";

// TODO: update if daily boards ever go above 5x5
const PARAMS = {
  rows: 5,
  cols: 5,
  isLockout: false,
  layers: 1,
  layerRevealSeconds: 0,
};

export default function useSoloBoard(
  squareNames: ReadonlyArray<string>,
  markedColors: ReadonlyArray<ReadonlyArray<BingosyncColor>>,
): BoardView {
  const feed = useMemo(
    () =>
      markedColors.flatMap((colors, squareIndex) =>
        // TODO: Update daily use use FeedColorMark
        colors.map((color): FeedColorMark => ({
          type: "color_mark",
          userId: 0,
          color,
          squareIndex,
          time: 0,
          isClear: false,
        })),
      ),
    [markedColors],
  );
  return useBoardView(useBoardState(feed, PARAMS, -60), squareNames);
}
