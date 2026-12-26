"use server";

import getSession from "../getSession";
import getSql from "../getSql";
import type { StreamLayout } from "../stream/draftStreamLayout";
import { LAYOUT_SCHEMA } from "./layoutSchema";

export default async function saveLayout(
  layout: StreamLayout,
): Promise<number> {
  const session = await getSession();
  if (session == null) {
    throw new Error("You must be signed in to save a layout");
  }
  const userId = Number(session.user.id);
  const {
    name,
    width,
    height,
    backgroundImageUrl,
    showBackgroundOnStream,
    isPublished,
    widgets,
    settings,
  } = LAYOUT_SCHEMA.parse(layout);
  const widgetsJson = JSON.stringify(widgets);
  const settingsJson = JSON.stringify(settings);

  const sql = getSql(false);
  if (layout.id == null) {
    const rows = await sql`
      INSERT INTO stream_layout (
        name,
        creator_id,
        width,
        height,
        background_image_url,
        show_background_on_stream,
        is_published,
        widgets,
        settings
      ) VALUES (
        ${name},
        ${userId},
        ${width},
        ${height},
        ${backgroundImageUrl},
        ${showBackgroundOnStream},
        ${isPublished},
        ${widgetsJson}::jsonb,
        ${settingsJson}::jsonb
      )
      RETURNING id
    `;
    return rows[0].id;
  }

  if (!Number.isInteger(layout.id)) {
    throw new Error("Invalid layout ID");
  }
  const rows = await sql`
    UPDATE stream_layout
    SET
      name = ${name},
      width = ${width},
      height = ${height},
      background_image_url = ${backgroundImageUrl},
      show_background_on_stream = ${showBackgroundOnStream},
      is_published = ${isPublished},
      widgets = ${widgetsJson}::jsonb,
      settings = ${settingsJson}::jsonb,
      date_updated = now()
    WHERE id = ${layout.id} AND creator_id = ${userId}
    RETURNING id
  `;
  if (rows.length === 0) {
    throw new Error("Layout not found");
  }
  return layout.id;
}
