import getSql from "../getSql";

export type LayoutSummary = {
  id: number;
  name: string;
};

export default async function fetchUserLayouts(
  userId: number,
): Promise<ReadonlyArray<LayoutSummary>> {
  const sql = getSql(false);
  const rows = await sql`
    SELECT id, name
    FROM stream_layout
    WHERE creator_id = ${userId}
    ORDER BY date_updated DESC
  `;
  return rows.map((row) => ({ id: row.id, name: row.name }));
}
