"use client";

import { useCallback, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { parseBackgroundImageUrl } from "./backgroundImage";
import CanvasViewport from "./CanvasViewport";
import LayoutSidebar from "./LayoutSidebar";
import saveLayout from "./saveLayout";
import { SAMPLE_GAME } from "./sampleGame";
import WidgetView from "./WidgetView";
import useCanvasScale from "./useCanvasScale";
import useEditorHistory from "./useEditorHistory";
import useMatchState from "./useMatchState";
import useSelection from "./useSelection";
import useUndoRedoShortcuts from "./useUndoRedoShortcuts";
import useWidgetInteractions from "./useWidgetInteractions";
import { createWidget } from "./widgetInfo";
import type { WidgetType } from "./widgetInfo";
import type { Widget } from "./widgetTypes";
import type { StreamLayout } from "../stream/draftStreamLayout";

type Props = {
  initialLayout: null | StreamLayout;
};

const initialWidgets: ReadonlyArray<Widget> = [
  {
    id: "1",
    type: "plain_text",
    x: 50,
    y: 50,
    z: 0,
    width: 100,
    height: 100,
    text: "Random widget",
    font: "default",
    defaultSize: 24,
    canShrink: true,
    minSize: 8,
  },
  {
    id: "2",
    type: "recent_game",
    x: 200,
    y: 50,
    z: 0,
    width: 60,
    height: 68,
    playerNum: 1,
    font: "default",
    hasDefaultTimer: true,
    recentGameNumber: 1,
  },
  {
    id: "3",
    type: "board",
    x: 350,
    y: 50,
    z: 0,
    width: 525,
    height: 475,
    font: "default",
    defaultSize: 100,
    canShrink: true,
    minSize: 9.1,
    color: { type: "custom_color", color: "#ffffff" },
    squarePadding: 5,
    borderWidth: 1,
    borderColor: "#424242",
    blankSquareColor: "#181818",
  },
];

export default function LayoutEditor({ initialLayout }: Props) {
  const [name, setName] = useState(initialLayout?.name ?? "Untitled layout");
  const [canvasSize, setCanvasSize] = useState({
    width: initialLayout?.width ?? 1920,
    height: initialLayout?.height ?? 1080,
  });
  const canvasWidth = canvasSize.width;
  const canvasHeight = canvasSize.height;
  const [backgroundImageUrl, setBackgroundImageUrl] = useState(
    initialLayout?.backgroundImageUrl ?? "",
  );
  const [showBackgroundOnStream, setShowBackgroundOnStream] = useState(
    initialLayout?.showBackgroundOnStream ?? true,
  );
  const handleCanvasSizeChange = useCallback(
    (width: number, height: number) => setCanvasSize({ width, height }),
    [],
  );

  const { widgets, commit, undo, redo } = useEditorHistory(
    initialLayout?.widgets ?? initialWidgets,
  );
  // null until a new layout is first saved
  const [layoutId, setLayoutId] = useState(initialLayout?.id ?? null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<null | string>(null);
  const match = useMatchState(SAMPLE_GAME, SAMPLE_GAME.feed);
  const [viewportEl, setViewportEl] = useState<HTMLDivElement | null>(null);
  const scale = useCanvasScale(viewportEl, canvasWidth, canvasHeight);
  const selection = useSelection();
  const { clearSelection, selectTargets, selectedTargets } = selection;

  const selectedWidgets = useMemo(() => {
    const selectedIds = new Set(
      selectedTargets.map((target) => target.dataset.id),
    );
    return widgets.filter((widget) => selectedIds.has(widget.id));
  }, [selectedTargets, widgets]);

  const interactions = useWidgetInteractions({
    canvasWidth,
    canvasHeight,
    scale,
    onCommit: commit,
  });

  const handleUndo = useCallback(() => {
    clearSelection();
    undo();
  }, [clearSelection, undo]);

  const handleRedo = useCallback(() => {
    clearSelection();
    redo();
  }, [clearSelection, redo]);

  const handleAddWidget = useCallback(
    (type: WidgetType) => {
      const id = crypto.randomUUID();
      // render the new widget right away so that it can be selected
      flushSync(() =>
        commit((widgets) => {
          const z = Math.max(0, ...widgets.map((widget) => widget.z + 1));
          const widget = createWidget(type, id, z);
          return [
            ...widgets,
            {
              ...widget,
              x: Math.max(0, (canvasWidth - widget.width) / 2),
              y: Math.max(0, (canvasHeight - widget.height) / 2),
            },
          ];
        }),
      );
      const element = viewportEl?.querySelector(
        `.editor-widget[data-id="${id}"]`,
      );
      if (element instanceof HTMLElement) {
        selectTargets([element]);
      }
    },
    [commit, canvasWidth, canvasHeight, viewportEl, selectTargets],
  );

  const handleWidgetChange = useCallback(
    (edited: Widget) =>
      commit((widgets) =>
        widgets.map((widget) => (widget.id === edited.id ? edited : widget)),
      ),
    [commit],
  );

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const savedId = await saveLayout({
        id: layoutId,
        // the server sets the creator, so this is ignored
        creatorId: initialLayout?.creatorId ?? 0,
        name,
        width: canvasWidth,
        height: canvasHeight,
        backgroundImageUrl:
          backgroundImageUrl.trim() === "" ? null : backgroundImageUrl.trim(),
        showBackgroundOnStream,
        widgets,
      });
      if (layoutId == null) {
        // show the new layout's URL without reloading the editor
        window.history.replaceState(null, "", `/layout/${savedId}`);
      }
      setLayoutId(savedId);
    } catch {
      setSaveError("Couldn't save the layout. Make sure you're signed in.");
    } finally {
      setIsSaving(false);
    }
  }, [
    layoutId,
    initialLayout,
    name,
    canvasWidth,
    canvasHeight,
    backgroundImageUrl,
    showBackgroundOnStream,
    widgets,
  ]);

  useUndoRedoShortcuts({ undo: handleUndo, redo: handleRedo });

  return (
    <div style={{ display: "flex", width: "100vw", height: "100vh" }}>
      <LayoutSidebar
        name={name}
        onNameChange={setName}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        onCanvasSizeChange={handleCanvasSizeChange}
        backgroundImageUrl={backgroundImageUrl}
        onBackgroundImageUrlChange={setBackgroundImageUrl}
        showBackgroundOnStream={showBackgroundOnStream}
        onShowBackgroundOnStreamChange={setShowBackgroundOnStream}
        selectedWidgets={selectedWidgets}
        onDeselect={clearSelection}
        onAddWidget={handleAddWidget}
        onWidgetChange={handleWidgetChange}
        onSave={handleSave}
        isSaving={isSaving}
        saveError={saveError}
      />
      <CanvasViewport
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        backgroundImageUrl={parseBackgroundImageUrl(backgroundImageUrl)}
        scale={scale}
        viewportEl={viewportEl}
        onViewportRef={setViewportEl}
        interactions={interactions}
        selection={selection}
      >
        {widgets.map((widget) => (
          <WidgetView key={widget.id} widget={widget} match={match} />
        ))}
      </CanvasViewport>
    </div>
  );
}
