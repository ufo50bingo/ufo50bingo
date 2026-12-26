"use client";

import {
  Accordion,
  Alert,
  Box,
  Button,
  Checkbox,
  CloseButton,
  Fieldset,
  Group,
  Menu,
  NumberInput,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useState } from "react";
import NotificationsSection from "../room/[id]/common/NotificationsSection";
import type {
  SetSoundChoices,
  SoundChoices,
} from "../room/[id]/common/NotificationsSection";
import { parseBackgroundImageUrl } from "./backgroundImage";
import CloneLayoutButton from "./CloneLayoutButton";
import DisplaySettingsSection from "./DisplaySettingsSection";
import WidgetEditor from "./WidgetEditor";
import type { WidgetsChangeHandler } from "./WidgetEditor";
import { WIDGET_TYPES, getWidgetLabel } from "./widgetInfo";
import type { WidgetType } from "./widgetInfo";
import type { PreviewMatch } from "./usePreviewMatch";
import type { Widget } from "./widgetTypes";
import { MAX_CANVAS_SIZE, MIN_CANVAS_SIZE } from "../stream/draftStreamLayout";
import type { DisplaySettings } from "../stream/draftStreamLayout";

type Props = {
  isReadOnly: boolean;
  name: string;
  onNameChange: (name: string) => void;
  canvasWidth: number;
  canvasHeight: number;
  onCanvasSizeChange: (width: number, height: number) => void;
  backgroundImageUrl: string;
  onBackgroundImageUrlChange: (url: string) => void;
  showBackgroundOnStream: boolean;
  onShowBackgroundOnStreamChange: (show: boolean) => void;
  isPublished: boolean;
  onIsPublishedChange: (isPublished: boolean) => void;
  soundChoices: SoundChoices;
  setSoundChoices: SetSoundChoices;
  displaySettings: DisplaySettings;
  onDisplaySettingsChange: (displaySettings: DisplaySettings) => void;
  iconSets: ReadonlyArray<string>;
  previewMatch: PreviewMatch;
  onAddWidget: (type: WidgetType) => void;
  selectedWidgets: ReadonlyArray<Widget>;
  onDeselect: () => void;
  onDeleteSelected: () => void;
  onWidgetsChange: WidgetsChangeHandler;
  onSave: () => void;
  onClone: null | ((name: string) => Promise<void>);
  isSaving: boolean;
  saveError: null | string;
};

export default function LayoutSidebar({
  isReadOnly,
  name,
  onNameChange,
  canvasWidth,
  canvasHeight,
  onCanvasSizeChange,
  backgroundImageUrl,
  onBackgroundImageUrlChange,
  showBackgroundOnStream,
  onShowBackgroundOnStreamChange,
  isPublished,
  onIsPublishedChange,
  soundChoices,
  setSoundChoices,
  displaySettings,
  onDisplaySettingsChange,
  iconSets,
  previewMatch,
  onAddWidget,
  selectedWidgets,
  onDeselect,
  onDeleteSelected,
  onWidgetsChange,
  onSave,
  onClone,
  isSaving,
  saveError,
}: Props) {
  return (
    <Box
      component="aside"
      p="md"
      style={{
        width: 300,
        flexShrink: 0,
        height: "100%",
        overflowY: "auto",
        borderRight: "1px solid var(--mantine-color-default-border)",
      }}
    >
      {selectedWidgets.length === 0 ? (
        <LayoutProperties
          isReadOnly={isReadOnly}
          name={name}
          onNameChange={onNameChange}
          canvasWidth={canvasWidth}
          canvasHeight={canvasHeight}
          onCanvasSizeChange={onCanvasSizeChange}
          backgroundImageUrl={backgroundImageUrl}
          onBackgroundImageUrlChange={onBackgroundImageUrlChange}
          showBackgroundOnStream={showBackgroundOnStream}
          onShowBackgroundOnStreamChange={onShowBackgroundOnStreamChange}
          isPublished={isPublished}
          onIsPublishedChange={onIsPublishedChange}
          soundChoices={soundChoices}
          setSoundChoices={setSoundChoices}
          displaySettings={displaySettings}
          onDisplaySettingsChange={onDisplaySettingsChange}
          iconSets={iconSets}
          previewMatch={previewMatch}
          onAddWidget={onAddWidget}
          onSave={onSave}
          onClone={onClone}
          isSaving={isSaving}
          saveError={saveError}
        />
      ) : (
        <SelectionProperties
          widgets={selectedWidgets}
          canvasWidth={canvasWidth}
          canvasHeight={canvasHeight}
          onDeselect={onDeselect}
          onDelete={onDeleteSelected}
          onWidgetsChange={onWidgetsChange}
        />
      )}
    </Box>
  );
}

function LayoutProperties({
  isReadOnly,
  name,
  onNameChange,
  canvasWidth,
  canvasHeight,
  onCanvasSizeChange,
  backgroundImageUrl,
  onBackgroundImageUrlChange,
  showBackgroundOnStream,
  onShowBackgroundOnStreamChange,
  isPublished,
  onIsPublishedChange,
  soundChoices,
  setSoundChoices,
  displaySettings,
  onDisplaySettingsChange,
  iconSets,
  previewMatch,
  onAddWidget,
  onSave,
  onClone,
  isSaving,
  saveError,
}: Omit<
  Props,
  "selectedWidgets" | "onDeselect" | "onDeleteSelected" | "onWidgetsChange"
>) {
  return (
    <Stack>
      <Group justify="space-between" wrap="nowrap">
        <Title order={4}>Layout</Title>
        {onClone != null && <CloneLayoutButton name={name} onClone={onClone} />}
      </Group>
      {isReadOnly && (
        <Alert>You do not own this layout. Clone it to edit.</Alert>
      )}
      <Fieldset variant="unstyled" disabled={isReadOnly}>
        <Stack>
          <TextInput
            label="Name"
            value={name}
            onChange={(event) => onNameChange(event.currentTarget.value)}
          />
          <Group grow gap="xs">
            <CanvasSizeInput
              label="Width"
              value={canvasWidth}
              onChange={(width) => onCanvasSizeChange(width, canvasHeight)}
            />
            <CanvasSizeInput
              label="Height"
              value={canvasHeight}
              onChange={(height) => onCanvasSizeChange(canvasWidth, height)}
            />
          </Group>
          <TextInput
            label="Background image URL"
            description="Upload to a service such as imgur, then paste the direct link to the image here"
            placeholder="https://"
            value={backgroundImageUrl}
            onChange={(event) =>
              onBackgroundImageUrlChange(event.currentTarget.value)
            }
            error={
              backgroundImageUrl.trim() !== "" &&
              parseBackgroundImageUrl(backgroundImageUrl) == null
                ? "Enter an http or https URL"
                : undefined
            }
          />
          <Checkbox
            label="Show background image on stream"
            checked={showBackgroundOnStream}
            onChange={(event) =>
              onShowBackgroundOnStreamChange(event.currentTarget.checked)
            }
          />
          <Accordion variant="contained">
            <DisplaySettingsSection
              displaySettings={displaySettings}
              onChange={onDisplaySettingsChange}
              iconSets={iconSets}
            />
            <NotificationsSection
              soundChoices={soundChoices}
              setSoundChoices={setSoundChoices}
            />
          </Accordion>
          <PreviewMatchInput previewMatch={previewMatch} />
          <Menu position="bottom-start">
            <Menu.Target>
              <Button>Add widget</Button>
            </Menu.Target>
            <Menu.Dropdown>
              {WIDGET_TYPES.map((type) => (
                <Menu.Item key={type} onClick={() => onAddWidget(type)}>
                  {getWidgetLabel(type)}
                </Menu.Item>
              ))}
            </Menu.Dropdown>
          </Menu>
          <Button onClick={onSave} loading={isSaving} color="green">
            Save
          </Button>
          {saveError != null && (
            <Text c="red" size="sm">
              {saveError}
            </Text>
          )}
          <Checkbox
            label="Publish layout for other casters"
            checked={isPublished}
            onChange={(event) =>
              onIsPublishedChange(event.currentTarget.checked)
            }
          />
        </Stack>
      </Fieldset>
    </Stack>
  );
}

function PreviewMatchInput({ previewMatch }: { previewMatch: PreviewMatch }) {
  const [value, setValue] = useState(previewMatch.matchId?.toString() ?? "");
  const trimmed = value.trim();
  const matchId = trimmed === "" ? null : Number(trimmed);
  const isValid = matchId == null || (Number.isInteger(matchId) && matchId > 0);
  const isLoaded = matchId === previewMatch.matchId;

  return (
    <div>
      <Group align="flex-end" gap="xs" wrap="nowrap">
        <TextInput
          style={{ flexGrow: 1 }}
          label="Preview match ID"
          value={value}
          onChange={(event) => setValue(event.currentTarget.value)}
          error={!isValid || previewMatch.error != null}
        />
        <Button
          loading={previewMatch.isLoading}
          disabled={!isValid || isLoaded}
          onClick={() => void previewMatch.load(matchId)}
        >
          Go
        </Button>
      </Group>
      {(!isValid || previewMatch.error != null) && (
        <Text c="red" size="sm" mt={4}>
          {!isValid ? "Enter a match ID number" : previewMatch.error}
        </Text>
      )}
    </div>
  );
}

export function CanvasSizeInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <NumberInput
      label={label}
      suffix=" px"
      value={value}
      min={MIN_CANVAS_SIZE}
      max={MAX_CANVAS_SIZE}
      allowDecimal={false}
      allowNegative={false}
      clampBehavior="strict"
      onChange={(newValue) => {
        // ignore intermediate states such as an empty input
        if (typeof newValue === "number" && newValue >= MIN_CANVAS_SIZE) {
          onChange(newValue);
        }
      }}
    />
  );
}

function SelectionProperties({
  widgets,
  canvasWidth,
  canvasHeight,
  onDeselect,
  onDelete,
  onWidgetsChange,
}: {
  widgets: ReadonlyArray<Widget>;
  canvasWidth: number;
  canvasHeight: number;
  onDeselect: () => void;
  onDelete: () => void;
  onWidgetsChange: WidgetsChangeHandler;
}) {
  const header = (
    <Group justify="space-between" wrap="nowrap">
      <Title order={4}>
        {widgets.length === 1
          ? `Edit ${getWidgetLabel(widgets[0].type)}`
          : `Edit ${widgets.length} widgets`}
      </Title>
      <CloseButton aria-label="Deselect" onClick={onDeselect} />
    </Group>
  );

  return (
    <Stack>
      {header}
      <WidgetEditor
        widgets={widgets}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        onChange={onWidgetsChange}
      />
      <Button color="red" variant="light" onClick={onDelete}>
        {widgets.length === 1
          ? "Delete widget"
          : `Delete ${widgets.length} widgets`}
      </Button>
    </Stack>
  );
}
