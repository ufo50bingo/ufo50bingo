import { Metadata } from "next";
import { fetchData } from "@/app/fetchFeed";
import getSql from "@/app/getSql";
import { DRAFT_STREAM_LAYOUT } from "../../draftStreamLayout";
import StreamClient from "../../StreamClient";

export const metadata: Metadata = {
  title: "UFO 50 Bingo Stream",
};

export default async function StreamPage({
  params,
}: {
  params: Promise<{ gameId: string; layoutId: string }>;
}) {
  // TODO: load the layout from layoutId once layouts are saved
  const { gameId: gameIdStr } = await params;
  const gameId = Number(gameIdStr);

  const sql = getSql(false);
  const game = await fetchData(sql, gameId, "spectate");

  return <StreamClient game={game} layout={DRAFT_STREAM_LAYOUT} />;
}
