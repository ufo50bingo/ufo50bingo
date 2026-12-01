"use server";

import { revalidatePath } from "next/cache";
import { fetchData } from "../fetchFeed";
import type { FeedEndGame } from "../fetchFeed";
import getSession from "../getSession";
import getSql from "../getSql";
import broadcastToSupabase from "../room/broadcastToSupabase";
import broadcastToWebsockets from "../room/broadcastToWebsockets";
import { USE_SUPABASE } from "../room/[id]/common/useSupabase";

const SECONDS_AFTER_LAST_ITEM = 5;

export default async function endMatch(gameId: number): Promise<void> {
  const session = await getSession();
  const user = session?.user;
  if (user == null) {
    throw new Error("You must be logged in to end a match.");
  }
  const userId = Number(user.id);

  const sql = getSql(false);
  const { game, feed } = await fetchData(sql, gameId, "spectate");
  const isMember = feed.some(
    (item) => item.type === "member" && item.userId === userId,
  );
  if (!isMember && user.isAdmin !== true) {
    throw new Error("Only participants in the match can end it.");
  }
  if (feed.some((item) => item.type === "end_game")) {
    throw new Error("This match has already ended.");
  }

  const endEvent: FeedEndGame = {
    type: "end_game",
    userId,
    time: (feed.at(-1)?.time ?? game.dateCreated) + SECONDS_AFTER_LAST_ITEM,
  };
  await Promise.all([
    sql`
      INSERT INTO end_game (game_id, time, user_id)
      VALUES (
        ${gameId},
        ${new Date(endEvent.time * 1000).toISOString()},
        ${userId}
      )
    `,
    USE_SUPABASE
      ? broadcastToSupabase(gameId, [endEvent], null)
      : broadcastToWebsockets(gameId, JSON.stringify(endEvent)),
  ]);

  revalidatePath("/matches");
  revalidatePath(`/match/${gameId}`);
}
