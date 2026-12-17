import { useMemo } from "react";
import { NewFeed } from "@/app/fetchFeed";
import BoardState, { BoardStateParams } from "./BoardState";

export default function useBoardState(
  feed: NewFeed,
  params: BoardStateParams,
  initialDuration: number,
): BoardState {
  return useMemo(
    () => BoardState.fromFeed(feed, params, initialDuration),
    [feed, params, initialDuration],
  );
}
