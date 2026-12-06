import { useMemo } from "react";
import type { SquareState } from "@/app/Board";
import type { BingosyncColor } from "@/app/color";
import type { FeedColorMark } from "@/app/fetchFeed";
import useNow from "@/app/room/[id]/common/useNow";
import type BoardState from "./BoardState";
import type { CellView } from "./BoardState";

// what is CURRENTLY shown on a board. Changes when new layers are revealed
export type BoardView = {
  squareNames: ReadonlyArray<string>;
  squareColors: ReadonlyArray<ReadonlyArray<BingosyncColor>>;
  // undefined if not a layered game
  squareStates: undefined | ReadonlyArray<SquareState>;
  squareLastMarks: ReadonlyArray<null | FeedColorMark>;
};

export default function useBoardView(
  boardState: BoardState,
  allSquareNames: ReadonlyArray<string>,
  time?: number,
): BoardView {
  const isLayered = boardState.layers > 1;
  const currentTime = useNow(
    isLayered && time == null ? boardState.getLastRevealTime() : null,
  );
  const now = time ?? currentTime;
  const cellViews: null | ReadonlyArray<CellView> = useMemo(
    () =>
      isLayered
        ? boardState.cells.map((_, cell) => boardState.getCellView(cell, now))
        : null,
    [isLayered, boardState, now],
  );
  // trick to make memoization better
  const shownGoalIndices = cellViews?.map((view) => view.goalIndex).join(",");
  const squareNames = useMemo(
    () =>
      shownGoalIndices != null
        ? shownGoalIndices
            .split(",")
            .map((goalIndex) => allSquareNames[Number(goalIndex)])
        : allSquareNames,
    [allSquareNames, shownGoalIndices],
  );
  return useMemo(
    () => ({
      squareNames,
      squareColors:
        cellViews != null
          ? cellViews.map((view) => (view.color != null ? [view.color] : []))
          : boardState.squares.map((colors) => [...colors]),
      squareLastMarks: boardState.lastMarks,
      squareStates: cellViews?.map((view) => ({
        layer: boardState.getLayer(view.goalIndex),
        layerCount: boardState.layers,
        isDimmed: view.isDimmed,
        isLocked: view.isLocked,
        countdown:
          view.secondsUntilReveal != null
            ? Math.ceil(view.secondsUntilReveal)
            : null,
      })),
    }),
    [boardState, cellViews, squareNames],
  );
}
