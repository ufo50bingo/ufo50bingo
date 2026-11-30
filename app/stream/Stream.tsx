"use client";

import WidgetContent, { getWidgetPositionStyle } from "../layout/WidgetContent";
import { SAMPLE_GAME } from "../layout/sampleGame";
import useMatchState from "../layout/useMatchState";
import type { StreamLayout } from "./draftStreamLayout";

export type StreamProps = {
  layout: StreamLayout;
};

export default function Stream({ layout }: StreamProps) {
  const match = useMatchState(SAMPLE_GAME, SAMPLE_GAME.feed);
  return (
    <div
      style={{
        position: "relative",
        width: layout.canvasWidth,
        height: layout.canvasHeight,
        overflow: "hidden",
      }}
    >
      {layout.widgets.map((widget) => (
        <div key={widget.id} style={getWidgetPositionStyle(widget)}>
          <WidgetContent widget={widget} match={match} />
        </div>
      ))}
    </div>
  );
}
