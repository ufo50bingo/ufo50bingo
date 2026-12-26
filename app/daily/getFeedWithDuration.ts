import { DailyFeedRow } from "../db";

export function getInitialDuration(isoDate: string, attempt: number): number {
  if (attempt > 0) {
    return 0;
  }
  return isoDate >= "2026-12-27" ? -120000 : -60000;
}

export default function getFeedWithDuration(
  feed: ReadonlyArray<DailyFeedRow>,
  attempt: number,
  isoDate: string,
): [number, DailyFeedRow][] {
  let accumulatedDuration = getInitialDuration(isoDate, attempt);
  let curStartTime: null | number = null;

  const withDuration: [number, DailyFeedRow][] = feed.map(
    (item: DailyFeedRow) => {
      switch (item.type) {
        case "clear":
        case "mark":
          break;
        case "reveal":
        case "unpause":
          if (curStartTime == null) {
            curStartTime = item.time;
          }
          break;
        case "pause":
          if (curStartTime != null) {
            accumulatedDuration += item.time - curStartTime;
            curStartTime = null;
          }
          break;
      }
      const thisDuration =
        curStartTime != null
          ? item.time - curStartTime + accumulatedDuration
          : accumulatedDuration;
      return [thisDuration, item];
    },
  );
  return withDuration;
}
