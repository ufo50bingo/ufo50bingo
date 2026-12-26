import getSql from "../getSql";
import { DEFAULT_LAYOUT_SETTINGS } from "../stream/draftStreamLayout";
import type { StreamLayout } from "../stream/draftStreamLayout";
import { fillMissingFields } from "./widgetInfo";

export default async function fetchLayout(
  id: number,
): Promise<null | StreamLayout> {
  const sql = getSql(false);
  const rows = await sql`
    SELECT id, name, creator_id, width, height, background_image_url,
      show_background_on_stream, is_published, widgets, settings
    FROM stream_layout
    WHERE id = ${id}
  `;
  if (rows.length === 0) {
    return null;
  }
  const row = rows[0];
  return {
    id: row.id,
    name: row.name,
    creatorId: row.creator_id,
    width: row.width,
    height: row.height,
    backgroundImageUrl: row.background_image_url,
    showBackgroundOnStream: row.show_background_on_stream,
    isPublished: row.is_published,
    // already parsed by getSql
    // fills in fields added after the layout was saved
    widgets: row.widgets.map(fillMissingFields),
    // fills in settings added after the layout was saved
    settings: {
      ...DEFAULT_LAYOUT_SETTINGS,
      ...row.settings,
      display: {
        ...DEFAULT_LAYOUT_SETTINGS.display,
        ...row.settings?.display,
      },
    },
  };
}
