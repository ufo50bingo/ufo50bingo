import getSql from "../getSql";
import type { LayoutSummary } from "./fetchUserLayouts";

export type PublishedLayout = LayoutSummary & { creatorName: string };

export default async function fetchPublishedLayouts(): Promise<
  ReadonlyArray<PublishedLayout>
> {
  const sql = getSql(false);
  const rows = await sql`
    SELECT stream_layout.id, stream_layout.name, "user".name AS creator_name
    FROM stream_layout
    INNER JOIN "user"
    ON stream_layout.creator_id = "user".id
    WHERE stream_layout.is_published
    ORDER BY stream_layout.date_updated DESC
  `;
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    creatorName: row.creator_name,
  }));
}
