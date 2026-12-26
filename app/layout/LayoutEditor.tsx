"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { parseBackgroundImageUrl } from "./backgroundImage";
import type { FullParsedGame } from "../fetchFeed";
import CanvasViewport from "./CanvasViewport";
import LayoutSidebar from "./LayoutSidebar";
import saveLayout from "./saveLayout";
import WidgetView from "./WidgetView";
import useCanvasScale from "./useCanvasScale";
import useEditorHistory from "./useEditorHistory";
import useMatchState from "./useMatchState";
import usePreviewMatch from "./usePreviewMatch";
import createSampleGame from "./sampleGame";
import useSelection from "./useSelection";
import useEditorShortcuts from "./useEditorShortcuts";
import useWidgetInteractions from "./useWidgetInteractions";
import { getBounds } from "./layoutGeometry";
import { createWidget } from "./widgetInfo";
import type { WidgetType } from "./widgetInfo";
import type { Widget } from "./widgetTypes";
import type { StreamLayout } from "../stream/draftStreamLayout";
import type { SetSoundChoices } from "../room/[id]/common/NotificationsSection";
import ForceDarkMode from "./ForceDarkMode";

const PASTE_OFFSET = 10;

type Props = {
  initialLayout: StreamLayout;
  isReadOnly: boolean;
  initialPreviewGame: null | FullParsedGame;
};

export default function LayoutEditor({
  initialLayout,
  isReadOnly,
  initialPreviewGame,
}: Props) {
  const [name, setName] = useState(initialLayout.name);
  const [canvasSize, setCanvasSize] = useState({
    width: initialLayout.width,
    height: initialLayout.height,
  });
  const canvasWidth = canvasSize.width;
  const canvasHeight = canvasSize.height;
  const [backgroundImageUrl, setBackgroundImageUrl] = useState(
    initialLayout.backgroundImageUrl ?? "",
  );
  const [showBackgroundOnStream, setShowBackgroundOnStream] = useState(
    initialLayout.showBackgroundOnStream,
  );
  const [isPublished, setIsPublished] = useState(initialLayout.isPublished);
  const [soundChoices, setSoundChoices] = useState(
    initialLayout.settings.sounds,
  );
  const [displaySettings, setDisplaySettings] = useState(
    initialLayout.settings.display,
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
    initialLayout.widgets,
  );
  // null until a new layout is first saved
  const [layoutId, setLayoutId] = useState(initialLayout.id);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<null | string>(null);
  const router = useRouter();
  const { previewBoardSize } = initialLayout.settings;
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

  const handleWidgetsChange = useCallback(
    (edited: ReadonlyArray<Widget>) => {
      const editedById = new Map(edited.map((widget) => [widget.id, widget]));
      commit((widgets) =>
        widgets.map((widget) => editedById.get(widget.id) ?? widget),
      );
    },
    [commit],
  );

  const handleDeleteSelected = useCallback(() => {
    const selectedIds = new Set(selectedWidgets.map((widget) => widget.id));
    clearSelection();
    commit((widgets) =>
      widgets.filter((widget) => !selectedIds.has(widget.id)),
    );
  }, [selectedWidgets, clearSelection, commit]);

  const copiedWidgetsRef = useRef<ReadonlyArray<Widget>>([]);

  const handleCopy = useCallback(() => {
    if (selectedWidgets.length > 0) {
      copiedWidgetsRef.current = selectedWidgets;
    }
  }, [selectedWidgets]);

  const handlePaste = useCallback(() => {
    if (isReadOnly || copiedWidgetsRef.current.length === 0) {
      return;
    }
    const bounds = getBounds(copiedWidgetsRef.current);
    const dx = getPasteOffset(bounds.x, bounds.width, canvasWidth);
    const dy = getPasteOffset(bounds.y, bounds.height, canvasHeight);
    const pasted = copiedWidgetsRef.current.map((widget) => ({
      ...widget,
      id: crypto.randomUUID(),
      x: widget.x + dx,
      y: widget.y + dy,
    }));
    // render the pasted widgets right away so that they can be selected
    flushSync(() => commit((widgets) => [...widgets, ...pasted]));
    const pastedIds = new Set(pasted.map((widget) => widget.id));
    const elements = [
      ...(viewportEl?.querySelectorAll<HTMLElement>(".editor-widget") ?? []),
    ].filter((element) => pastedIds.has(element.dataset.id ?? ""));
    selectTargets(elements);
  }, [
    isReadOnly,
    canvasWidth,
    canvasHeight,
    commit,
    viewportEl,
    selectTargets,
  ]);

  const currentLayout = useMemo(
    (): StreamLayout => ({
      id: layoutId,
      // the server sets the creator, so this is ignored
      creatorId: initialLayout.creatorId,
      name,
      width: canvasWidth,
      height: canvasHeight,
      backgroundImageUrl:
        backgroundImageUrl.trim() === "" ? null : backgroundImageUrl.trim(),
      showBackgroundOnStream,
      isPublished,
      widgets,
      settings: {
        sounds: soundChoices,
        display: displaySettings,
        previewMatchId: previewMatch.matchId,
        previewBoardSize,
      },
    }),
    [
      layoutId,
      initialLayout.creatorId,
      name,
      canvasWidth,
      canvasHeight,
      backgroundImageUrl,
      showBackgroundOnStream,
      isPublished,
      widgets,
      soundChoices,
      displaySettings,
      previewMatch.matchId,
      previewBoardSize,
    ],
  );

  const currentLayoutJson = useMemo(
    () => JSON.stringify(currentLayout),
    [currentLayout],
  );
  const [savedLayoutJson, setSavedLayoutJson] = useState(currentLayoutJson);
  const hasUnsavedChanges =
    !isReadOnly && currentLayoutJson !== savedLayoutJson;

  useEffect(() => {
    if (!hasUnsavedChanges) {
      return;
    }
    const handleBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const savedId = await saveLayout(currentLayout);
      if (layoutId == null) {
        // show the new layout's URL without reloading the editor
        window.history.replaceState(null, "", `/layout/${savedId}`);
      }
      setLayoutId(savedId);
      setSavedLayoutJson(JSON.stringify({ ...currentLayout, id: savedId }));
    } catch {
      setSaveError("Couldn't save the layout. Make sure you're signed in.");
    } finally {
      setIsSaving(false);
    }
  }, [currentLayout, layoutId]);

  const handleClone = useCallback(
    async (cloneName: string) => {
      const clonedId = await saveLayout({
        ...currentLayout,
        id: null,
        name: cloneName,
        isPublished: false,
      });
      router.push(`/layout/${clonedId}`);
    },
    [currentLayout, router],
  );

  useEditorShortcuts({
    undo: handleUndo,
    redo: handleRedo,
    copy: handleCopy,
    paste: handlePaste,
    save: isReadOnly || isSaving ? null : handleSave,
  });

  return (
    <div style={{ display: "flex", width: "100vw", height: "100vh" }}>
      <LayoutSidebar
        isReadOnly={isReadOnly}
        name={name}
        onNameChange={setName}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        onCanvasSizeChange={handleCanvasSizeChange}
        backgroundImageUrl={backgroundImageUrl}
        onBackgroundImageUrlChange={setBackgroundImageUrl}
        showBackgroundOnStream={showBackgroundOnStream}
        onShowBackgroundOnStreamChange={setShowBackgroundOnStream}
        isPublished={isPublished}
        onIsPublishedChange={setIsPublished}
        soundChoices={soundChoices}
        displaySettings={displaySettings}
        onDisplaySettingsChange={setDisplaySettings}
        iconSets={match.iconSets}
        setSoundChoices={soundChoiceSetters}
        previewMatch={previewMatch}
        selectedWidgets={selectedWidgets}
        onDeselect={clearSelection}
        onDeleteSelected={handleDeleteSelected}
        onAddWidget={handleAddWidget}
        onWidgetsChange={handleWidgetsChange}
        onSave={handleSave}
        onClone={layoutId != null ? handleClone : null}
        isSaving={isSaving}
        saveError={saveError}
      />
      <ForceDarkMode>
        <CanvasViewport
          isReadOnly={isReadOnly}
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
      </ForceDarkMode>
    </div>
  );
}

// shift pasted widgets forward if they fit on the canvas, otherwise backward
function getPasteOffset(
  start: number,
  size: number,
  canvasSize: number,
): number {
  if (start + size + PASTE_OFFSET <= canvasSize) {
    return PASTE_OFFSET;
  }
  if (start >= PASTE_OFFSET) {
    return -PASTE_OFFSET;
  }
  return 0;
}
