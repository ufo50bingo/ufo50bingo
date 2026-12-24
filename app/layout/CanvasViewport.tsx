"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { getBackgroundImageStyle } from "./backgroundImage";
import ForceDarkMode from "./ForceDarkMode";
import SelectionControls from "./SelectionControls";
import type { SelectionApi } from "./useSelection";
import type { WidgetInteractionHandlers } from "./useWidgetInteractions";

type Props = {
  isReadOnly: boolean;
  canvasWidth: number;
  canvasHeight: number;
  backgroundImageUrl: null | string;
  scale: number;
  viewportEl: HTMLDivElement | null;
  onViewportRef: (element: HTMLDivElement | null) => void;
  interactions: WidgetInteractionHandlers;
  selection: SelectionApi;
  children: ReactNode;
};

export default function CanvasViewport({
  isReadOnly,
  canvasWidth,
  canvasHeight,
  backgroundImageUrl,
  scale,
  viewportEl,
  onViewportRef,
  interactions,
  selection,
  children,
}: Props) {
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);

  return (
    <div
      ref={onViewportRef}
      style={{
        flex: 1,
        minWidth: 0,
        height: "100%",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
      }}
    >
      <div
        style={{
          width: canvasWidth * scale,
          height: canvasHeight * scale,
          position: "relative",
          flexShrink: 0,
        }}
      >
        <div
          ref={setStageEl}
          className="editor-stage"
          style={{
            width: canvasWidth,
            height: canvasHeight,
            position: "absolute",
            top: 0,
            left: 0,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            ...(backgroundImageUrl != null
              ? getBackgroundImageStyle(backgroundImageUrl)
              : {
                  backgroundImage:
                    "repeating-conic-gradient(#3a3a3a 0% 25%, #2a2a2a 0% 50%)",
                  backgroundSize: "40px 40px",
                }),
          }}
        >
          {children}

          {!isReadOnly && viewportEl != null && stageEl != null && (
            <SelectionControls
              viewportEl={viewportEl}
              stageEl={stageEl}
              interactions={interactions}
              selection={selection}
            />
          )}
        </div>
      </div>
    </div>
  );
}
