"use server";

import { fetchData } from "../fetchFeed";
import type { FullParsedGame } from "../fetchFeed";
import getSql from "../getSql";

export default async function fetchPreviewGame(
  matchId: number,
): Promise<null | FullParsedGame> {
  if (!Number.isInteger(matchId) || matchId <= 0) {
    return null;
  }
  try {
    return await fetchData(getSql(false), matchId, "spectate");
  } catch {
    return null;
  }
}
