import getSql from "../getSql";
import { DEFAULT_LAYOUT_SETTINGS } from "../stream/draftStreamLayout";
import type { StreamLayout } from "../stream/draftStreamLayout";
import { CENTERED, hasTextAlign } from "./widgetInfo";
import type { Widget } from "./widgetTypes";

export default async function fetchLayout(
  id: number,
): Promise<null | StreamLayout> {
  const sql = getSql(false);
  const rows = await sql`
    SELECT id, name, creator_id, width, height, background_image_url,
      show_background_on_stream, widgets, settings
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
    // already parsed by getSql
    // fills in missing text alignment if necessary
    widgets: row.widgets.map((widget: Widget) =>
      hasTextAlign(widget.type) ? { ...CENTERED, ...widget } : widget,
    ),
    // fills in settings added after the layout was saved
    settings: { ...DEFAULT_LAYOUT_SETTINGS, ...row.settings },
  };
}
