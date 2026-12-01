"use client";

import { useCallback, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { parseBackgroundImageUrl } from "./backgroundImage";
import type { FullParsedGame } from "../fetchFeed";
import CanvasViewport from "./CanvasViewport";
import {
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_CANVAS_WIDTH,
  DEFAULT_WIDGETS,
} from "./defaultLayout";
import LayoutSidebar from "./LayoutSidebar";
import saveLayout from "./saveLayout";
import WidgetView from "./WidgetView";
import useCanvasScale from "./useCanvasScale";
import useEditorHistory from "./useEditorHistory";
import useMatchState from "./useMatchState";
import usePreviewMatch from "./usePreviewMatch";
import createSampleGame from "./sampleGame";
import useSelection from "./useSelection";
import useUndoRedoShortcuts from "./useUndoRedoShortcuts";
import useWidgetInteractions from "./useWidgetInteractions";
import { createWidget } from "./widgetInfo";
import type { WidgetType } from "./widgetInfo";
import type { Widget } from "./widgetTypes";
import { DEFAULT_LAYOUT_SETTINGS } from "../stream/draftStreamLayout";
import type { StreamLayout } from "../stream/draftStreamLayout";
import type { SetSoundChoices } from "../room/[id]/common/NotificationsSection";

type Props = {
  initialLayout: null | StreamLayout;
  initialPreviewGame: null | FullParsedGame;
};

export default function LayoutEditor({
  initialLayout,
  initialPreviewGame,
}: Props) {
  const [name, setName] = useState(initialLayout?.name ?? "Untitled layout");
  const [canvasSize, setCanvasSize] = useState({
    width: initialLayout?.width ?? DEFAULT_CANVAS_WIDTH,
    height: initialLayout?.height ?? DEFAULT_CANVAS_HEIGHT,
  });
  const canvasWidth = canvasSize.width;
  const canvasHeight = canvasSize.height;
  const [backgroundImageUrl, setBackgroundImageUrl] = useState(
    initialLayout?.backgroundImageUrl ?? "",
  );
  const [showBackgroundOnStream, setShowBackgroundOnStream] = useState(
    initialLayout?.showBackgroundOnStream ?? true,
  );
  const [soundChoices, setSoundChoices] = useState(
    initialLayout?.settings.sounds ?? DEFAULT_LAYOUT_SETTINGS.sounds,
  );
  const [displaySettings, setDisplaySettings] = useState(
    initialLayout?.settings.display ?? DEFAULT_LAYOUT_SETTINGS.display,
  );
  const soundChoiceSetters = useMemo(
    (): SetSoundChoices => ({
      setPause: (pause) => setSoundChoices((sounds) => ({ ...sounds, pause })),
      setSquare: (square) =>
        setSoundChoices((sounds) => ({ ...sounds, square })),
      setChat: (chat) => setSoundChoices((sounds) => ({ ...sounds, chat })),
    }),
    [],
  );
  const handleCanvasSizeChange = useCallback(
    (width: number, height: number) => setCanvasSize({ width, height }),
    [],
  );

  const { widgets, commit, undo, redo } = useEditorHistory(
    initialLayout?.widgets ?? DEFAULT_WIDGETS,
  );
  // null until a new layout is first saved
  const [layoutId, setLayoutId] = useState(initialLayout?.id ?? null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<null | string>(null);
  const previewBoardSize =
    initialLayout?.settings.previewBoardSize ??
    DEFAULT_LAYOUT_SETTINGS.previewBoardSize;
  const sampleGame = useMemo(
    () => createSampleGame(previewBoardSize.rows, previewBoardSize.cols),
    [previewBoardSize.rows, previewBoardSize.cols],
  );
  const previewMatch = usePreviewMatch(initialPreviewGame, sampleGame);
  const match = useMatchState(previewMatch.game, previewMatch.game.feed);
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
        settings: {
          sounds: soundChoices,
          display: displaySettings,
          previewMatchId: previewMatch.matchId,
          previewBoardSize,
        },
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
    soundChoices,
    displaySettings,
    previewMatch.matchId,
    previewBoardSize,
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
        soundChoices={soundChoices}
        displaySettings={displaySettings}
        onDisplaySettingsChange={setDisplaySettings}
        iconSets={match.iconSets}
        setSoundChoices={soundChoiceSetters}
        previewMatch={previewMatch}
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
          <WidgetView
            key={widget.id}
            widget={widget}
            match={match}
            display={displaySettings}
          />
        ))}
      </CanvasViewport>
    </div>
  );
}
