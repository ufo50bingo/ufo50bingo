"use server";

import getSession from "../getSession";
import getSql from "../getSql";

export default async function deleteLayout(id: number): Promise<void> {
  const session = await getSession();
  if (session == null) {
    throw new Error("You must be signed in to delete a layout");
  }
  if (!Number.isInteger(id)) {
    throw new Error("Invalid layout ID");
  }
  const sql = getSql(false);
  const rows = await sql`
    DELETE FROM stream_layout
    WHERE id = ${id} AND creator_id = ${Number(session.user.id)}
    RETURNING id
  `;
  if (rows.length === 0) {
    throw new Error("Layout not found");
  }
}
