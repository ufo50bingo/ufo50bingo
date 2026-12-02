"use server";

import {
  fetchData,
  fetchDisconnectSql,
  fetchMemberSql,
  NewFeed,
  parseDisconnectResult,
  parseMemberResult,
} from "@/app/fetchFeed";
import getSql from "@/app/getSql";

export default async function refetchFeed(
  gameId: number,
  isPlay: boolean,
): Promise<NewFeed> {
  const sql = getSql(false);
  if (!isPlay) {
    return (await fetchData(sql, gameId, "spectate")).feed;
  }
  const [data, memberResult] = await Promise.all([
    fetchData(sql, gameId, "play"),
    sql.transaction([
      fetchMemberSql(sql, gameId),
      fetchDisconnectSql(sql, gameId),
    ]),
  ]);
  const feed = [
    ...data.feed,
    ...parseMemberResult(memberResult[0]),
    ...parseDisconnectResult(memberResult[1]),
  ];
  feed.sort((a, b) => a.time - b.time);
  return feed;
}
