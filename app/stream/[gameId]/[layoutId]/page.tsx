import { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchData } from "@/app/fetchFeed";
import getSql from "@/app/getSql";
import fetchLayout from "@/app/layout/fetchLayout";
import StreamClient from "../../StreamClient";

export const metadata: Metadata = {
  title: "UFO 50 Bingo Stream",
};

export default async function StreamPage({
  params,
}: {
  params: Promise<{ gameId: string; layoutId: string }>;
}) {
  const { gameId: gameIdStr, layoutId: layoutIdStr } = await params;
  const gameId = Number(gameIdStr);
  const layoutId = Number(layoutIdStr);
  if (!Number.isInteger(layoutId)) {
    notFound();
  }

  // TODO: do these in one transaction
  const sql = getSql(false);
  const [game, layout] = await Promise.all([
    fetchData(sql, gameId, "spectate"),
    fetchLayout(layoutId),
  ]);
  if (layout == null) {
    notFound();
  }

  return <StreamClient game={game} layout={layout} />;
}
