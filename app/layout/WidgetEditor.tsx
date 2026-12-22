"use client";

import type { FocusEvent } from "react";
import {
  Checkbox,
  ColorInput,
  Group,
  Input,
  MultiSelect,
  NumberInput,
  SegmentedControl,
  Stack,
  Textarea,
} from "@mantine/core";
import {
  FEED_EVENT_GROUP_OPTIONS,
  getHiddenTypes,
  getShownGroups,
} from "./feedEventTypes";
import LayoutFontSelector from "./LayoutFontSelector";
import { isAspectRatioLocked } from "./widgetInfo";
import type { HorizontalAlign, VerticalAlign, Widget } from "./widgetTypes";

export type WidgetsChangeHandler = (edited: ReadonlyArray<Widget>) => void;

type Props = {
  widgets: ReadonlyArray<Widget>;
  canvasWidth: number;
  canvasHeight: number;
  onChange: WidgetsChangeHandler;
};

const MIXED = "Mixed";
const DEFAULT_DIFFICULTY_TAG_SIZE = 18;

type WithField<K extends string> = Extract<Widget, Record<K, unknown>>;

// the widgets if all of them have the field, otherwise null
function withField<K extends string>(
  widgets: ReadonlyArray<Widget>,
  key: K,
): null | ReadonlyArray<WithField<K>> {
  return widgets.every((widget) => key in widget)
    ? (widgets as ReadonlyArray<WithField<K>>)
    : null;
}

// the value if all of them are the same, otherwise null (mixed)
function getShared<T>(values: ReadonlyArray<T>): null | T {
  return values.every((value) => value === values[0]) ? values[0] : null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getSizeLimits(
  widget: Widget,
  canvasWidth: number,
  canvasHeight: number,
) {
  const ratio = isAspectRatioLocked(widget.type)
    ? widget.width / widget.height
    : null;
  const spaceWidth = canvasWidth - widget.x;
  const spaceHeight = canvasHeight - widget.y;
  return {
    ratio,
    minWidth: ratio != null ? Math.max(1, ratio) : 1,
    minHeight: ratio != null ? Math.max(1, 1 / ratio) : 1,
    maxWidth:
      ratio != null ? Math.min(spaceWidth, spaceHeight * ratio) : spaceWidth,
    maxHeight:
      ratio != null ? Math.min(spaceHeight, spaceWidth / ratio) : spaceHeight,
  };
}

function commitTextOnBlur(
  value: null | string,
  onChange: (value: string) => void,
) {
  return (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newValue = event.currentTarget.value;
    if (newValue !== (value ?? "")) {
      onChange(newValue);
    }
  };
}

export default function WidgetEditor({
  widgets,
  canvasWidth,
  canvasHeight,
  onChange,
}: Props) {
  const limits = widgets.map((widget) =>
    getSizeLimits(widget, canvasWidth, canvasHeight),
  );

  const plainTexts = withField(widgets, "text");
  const bordered = withField(widgets, "borderWidth");
  const boards = withField(widgets, "squarePadding");
  const withTagSize = withField(widgets, "difficultyTagSize");
  const withBackground = withField(widgets, "backgroundColor");
  const withPlayer = withField(widgets, "playerNum");
  const recentGames = withField(widgets, "recentGameNumber");
  const generals = withField(widgets, "generalNumber");
  const withSize = withField(widgets, "defaultSize");
  const shrinkable = withField(widgets, "canShrink");
  const aligned = withField(widgets, "horizontalAlign");
  const colored = withField(widgets, "color");
  const withDefaultTimer = withField(widgets, "hasDefaultTimer");
  const withShowStart = withField(widgets, "showStart");
  const withInsetCount = withField(widgets, "hasInsetCount");
  const withDefaultBackground = withField(widgets, "hasDefaultBackground");
  const withTiebreaker = withField(widgets, "showTiebreaker");
  const withCustomName = withField(widgets, "allowCustomName");
  const feeds = withField(widgets, "hiddenEventTypes");
  const shownGroupLists =
    feeds?.map((w) => getShownGroups(w.hiddenEventTypes)) ?? [];
  const sharedShownGroups =
    getShared(shownGroupLists.map((groups) => groups.join(","))) != null
      ? shownGroupLists[0]
      : null;

  const sharedText =
    plainTexts != null ? getShared(plainTexts.map((w) => w.text)) : null;

  return (
    <Stack>
      <Group grow gap="xs">
        <NumberField
          label="X"
          min={0}
          max={Math.max(...widgets.map((w) => canvasWidth - w.width))}
          values={widgets.map((w) => w.x)}
          onChange={(x) =>
            onChange(
              widgets.map((w) => ({
                ...w,
                x: clamp(x, 0, Math.max(0, canvasWidth - w.width)),
              })),
            )
          }
        />
        <NumberField
          label="Y"
          min={0}
          max={Math.max(...widgets.map((w) => canvasHeight - w.height))}
          values={widgets.map((w) => w.y)}
          onChange={(y) =>
            onChange(
              widgets.map((w) => ({
                ...w,
                y: clamp(y, 0, Math.max(0, canvasHeight - w.height)),
              })),
            )
          }
        />
        <NumberField
          label="Z"
          values={widgets.map((w) => w.z)}
          onChange={(z) => onChange(widgets.map((w) => ({ ...w, z })))}
        />
      </Group>
      <Group grow gap="xs">
        <NumberField
          label="Width"
          min={Math.min(...limits.map((l) => l.minWidth))}
          max={Math.max(...limits.map((l) => l.maxWidth))}
          values={widgets.map((w) => w.width)}
          onChange={(value) =>
            onChange(
              widgets.map((w, i) => {
                const { ratio, minWidth, maxWidth } = limits[i];
                const width = clamp(value, minWidth, maxWidth);
                return {
                  ...w,
                  width,
                  height: ratio != null ? width / ratio : w.height,
                };
              }),
            )
          }
        />
        <NumberField
          label="Height"
          min={Math.min(...limits.map((l) => l.minHeight))}
          max={Math.max(...limits.map((l) => l.maxHeight))}
          values={widgets.map((w) => w.height)}
          onChange={(value) =>
            onChange(
              widgets.map((w, i) => {
                const { ratio, minHeight, maxHeight } = limits[i];
                const height = clamp(value, minHeight, maxHeight);
                return {
                  ...w,
                  height,
                  width: ratio != null ? height * ratio : w.width,
                };
              }),
            )
          }
        />
      </Group>

      {plainTexts != null && (
        <Textarea
          key={sharedText ?? MIXED}
          label="Text"
          autosize
          minRows={2}
          defaultValue={sharedText ?? ""}
          placeholder={sharedText == null ? MIXED : undefined}
          onBlur={commitTextOnBlur(sharedText, (text) =>
            onChange(plainTexts.map((w) => ({ ...w, text }))),
          )}
        />
      )}

      {bordered != null && (
        <Group grow gap="xs">
          <NumberField
            label="Border width"
            min={0}
            values={bordered.map((w) => w.borderWidth)}
            onChange={(borderWidth) =>
              onChange(bordered.map((w) => ({ ...w, borderWidth })))
            }
          />
          <ColorStringInput
            label="Border color"
            values={bordered.map((w) => w.borderColor)}
            onChange={(borderColor) =>
              onChange(bordered.map((w) => ({ ...w, borderColor })))
            }
          />
        </Group>
      )}
      {boards != null && (
        <Group grow gap="xs">
          <NumberField
            label="Square padding"
            min={0}
            values={boards.map((w) => w.squarePadding)}
            onChange={(squarePadding) =>
              onChange(boards.map((w) => ({ ...w, squarePadding })))
            }
          />
          <ColorStringInput
            label="Blank square color"
            values={boards.map((w) => w.blankSquareColor)}
            onChange={(blankSquareColor) =>
              onChange(boards.map((w) => ({ ...w, blankSquareColor })))
            }
          />
        </Group>
      )}
      {withTagSize != null && (
        <>
          <BooleanField
            label="Scale difficulty tags automatically"
            values={withTagSize.map((w) => w.difficultyTagSize == null)}
            onChange={(isAuto) =>
              onChange(
                withTagSize.map((w) => ({
                  ...w,
                  difficultyTagSize: isAuto
                    ? null
                    : (w.difficultyTagSize ?? DEFAULT_DIFFICULTY_TAG_SIZE),
                })),
              )
            }
          />
          <NumberField
            label="Difficulty tag size"
            min={1}
            disabled={!withTagSize.every((w) => w.difficultyTagSize != null)}
            values={withTagSize.map(
              (w) => w.difficultyTagSize ?? DEFAULT_DIFFICULTY_TAG_SIZE,
            )}
            onChange={(difficultyTagSize) =>
              onChange(withTagSize.map((w) => ({ ...w, difficultyTagSize })))
            }
          />
        </>
      )}
      {withBackground != null && (
        <ColorStringInput
          label="Background color"
          values={withBackground.map((w) => w.backgroundColor)}
          onChange={(backgroundColor) =>
            onChange(withBackground.map((w) => ({ ...w, backgroundColor })))
          }
        />
      )}

      {withPlayer != null && (
        <NumberField
          label="Player number"
          min={1}
          values={withPlayer.map((w) => w.playerNum)}
          onChange={(playerNum) =>
            onChange(withPlayer.map((w) => ({ ...w, playerNum })))
          }
        />
      )}
      {recentGames != null && (
        <NumberField
          label="Recent game number"
          min={1}
          values={recentGames.map((w) => w.recentGameNumber)}
          onChange={(recentGameNumber) =>
            onChange(recentGames.map((w) => ({ ...w, recentGameNumber })))
          }
        />
      )}
      {generals != null && (
        <NumberField
          label="General number"
          min={1}
          values={generals.map((w) => w.generalNumber)}
          onChange={(generalNumber) =>
            onChange(generals.map((w) => ({ ...w, generalNumber })))
          }
        />
      )}

      <LayoutFontSelector
        font={getShared(widgets.map((w) => w.font))}
        setFont={(font) => onChange(widgets.map((w) => ({ ...w, font })))}
      />
      {withSize != null && (
        <NumberField
          label="Font size"
          min={1}
          values={withSize.map((w) => w.defaultSize)}
          onChange={(defaultSize) =>
            onChange(withSize.map((w) => ({ ...w, defaultSize })))
          }
        />
      )}
      {shrinkable != null && (
        <>
          <BooleanField
            label="Shrink text to fit"
            values={shrinkable.map((w) => w.canShrink)}
            onChange={(canShrink) =>
              onChange(shrinkable.map((w) => ({ ...w, canShrink })))
            }
          />
          <NumberField
            label="Minimum font size"
            min={1}
            disabled={!shrinkable.every((w) => w.canShrink)}
            values={shrinkable.map((w) => w.minSize)}
            onChange={(minSize) =>
              onChange(shrinkable.map((w) => ({ ...w, minSize })))
            }
          />
        </>
      )}

      {aligned != null && (
        <>
          <Input.Wrapper label="Horizontal alignment">
            <SegmentedControl
              fullWidth
              data={[
                { value: "left", label: "Left" },
                { value: "center", label: "Center" },
                { value: "right", label: "Right" },
              ]}
              // nothing is highlighted when mixed
              value={getShared(aligned.map((w) => w.horizontalAlign)) ?? ""}
              onChange={(value) =>
                onChange(
                  aligned.map((w) => ({
                    ...w,
                    horizontalAlign: value as HorizontalAlign,
                  })),
                )
              }
            />
          </Input.Wrapper>
          <Input.Wrapper label="Vertical alignment">
            <SegmentedControl
              fullWidth
              data={[
                { value: "top", label: "Top" },
                { value: "center", label: "Center" },
                { value: "bottom", label: "Bottom" },
              ]}
              value={getShared(aligned.map((w) => w.verticalAlign)) ?? ""}
              onChange={(value) =>
                onChange(
                  aligned.map((w) => ({
                    ...w,
                    verticalAlign: value as VerticalAlign,
                  })),
                )
              }
            />
          </Input.Wrapper>
          <NumberField
            label="Left padding"
            min={0}
            values={aligned.map((w) => w.paddingLeft)}
            onChange={(paddingLeft) =>
              onChange(aligned.map((w) => ({ ...w, paddingLeft })))
            }
          />
          <NumberField
            label="Right padding"
            min={0}
            values={aligned.map((w) => w.paddingRight)}
            onChange={(paddingRight) =>
              onChange(aligned.map((w) => ({ ...w, paddingRight })))
            }
          />
          <NumberField
            label="Top padding"
            min={0}
            values={aligned.map((w) => w.paddingTop)}
            onChange={(paddingTop) =>
              onChange(aligned.map((w) => ({ ...w, paddingTop })))
            }
          />
          <NumberField
            label="Bottom padding"
            min={0}
            values={aligned.map((w) => w.paddingBottom)}
            onChange={(paddingBottom) =>
              onChange(aligned.map((w) => ({ ...w, paddingBottom })))
            }
          />
        </>
      )}

      {colored != null && (
        <ColorField
          colors={colored.map((w) => w.color)}
          onChange={(color) => onChange(colored.map((w) => ({ ...w, color })))}
        />
      )}

      {withDefaultTimer != null && (
        <BooleanField
          label="Show default timer"
          values={withDefaultTimer.map((w) => w.hasDefaultTimer)}
          onChange={(hasDefaultTimer) =>
            onChange(withDefaultTimer.map((w) => ({ ...w, hasDefaultTimer })))
          }
        />
      )}
      {withShowStart != null && (
        <BooleanField
          label="Show start"
          values={withShowStart.map((w) => w.showStart)}
          onChange={(showStart) =>
            onChange(withShowStart.map((w) => ({ ...w, showStart })))
          }
        />
      )}
      {withInsetCount != null && (
        <BooleanField
          label="Show inset count"
          values={withInsetCount.map((w) => w.hasInsetCount)}
          onChange={(hasInsetCount) =>
            onChange(withInsetCount.map((w) => ({ ...w, hasInsetCount })))
          }
        />
      )}
      {withDefaultBackground != null && (
        <BooleanField
          label="Show default background"
          values={withDefaultBackground.map((w) => w.hasDefaultBackground)}
          onChange={(hasDefaultBackground) =>
            onChange(
              withDefaultBackground.map((w) => ({
                ...w,
                hasDefaultBackground,
              })),
            )
          }
        />
      )}
      {withTiebreaker != null && (
        <BooleanField
          label="Show tiebreaker"
          values={withTiebreaker.map((w) => w.showTiebreaker)}
          onChange={(showTiebreaker) =>
            onChange(withTiebreaker.map((w) => ({ ...w, showTiebreaker })))
          }
        />
      )}
      {withCustomName != null && (
        <BooleanField
          label="Allow custom name"
          values={withCustomName.map((w) => w.allowCustomName)}
          onChange={(allowCustomName) =>
            onChange(withCustomName.map((w) => ({ ...w, allowCustomName })))
          }
        />
      )}
      {feeds != null && (
        <Input.Wrapper label="Time format">
          <SegmentedControl
            fullWidth
            data={[
              { value: "absolute", label: "Absolute" },
              { value: "relative", label: "Relative" },
            ]}
            value={getShared(feeds.map((w) => w.timeFormat)) ?? ""}
            onChange={(value) =>
              onChange(
                feeds.map((w) => ({
                  ...w,
                  timeFormat: value as "absolute" | "relative",
                })),
              )
            }
          />
        </Input.Wrapper>
      )}
      {feeds != null && (
        <MultiSelect
          label="Shown events"
          data={FEED_EVENT_GROUP_OPTIONS}
          value={sharedShownGroups ?? []}
          placeholder={sharedShownGroups == null ? MIXED : ""}
          onChange={(groups) =>
            onChange(
              feeds.map((w) => ({
                ...w,
                hiddenEventTypes: getHiddenTypes(groups),
              })),
            )
          }
        />
      )}
    </Stack>
  );
}

type WidgetColor = WithField<"color">["color"];

const DEFAULT_CUSTOM_COLOR = "#ffffff";
const DEFAULT_PLAYER_NUM = 1;

function ColorField({
  colors,
  onChange,
}: {
  colors: ReadonlyArray<WidgetColor>;
  onChange: (color: WidgetColor) => void;
}) {
  const sharedType = getShared(colors.map((color) => color.type));
  return (
    <Stack gap={4}>
      <SegmentedControl
        data={[
          { value: "player_color", label: "Player color" },
          { value: "custom_color", label: "Custom color" },
        ]}
        value={sharedType ?? ""}
        onChange={(type) =>
          onChange(
            type === "player_color"
              ? { type: "player_color", playerNum: DEFAULT_PLAYER_NUM }
              : { type: "custom_color", color: DEFAULT_CUSTOM_COLOR },
          )
        }
      />
      {sharedType === "player_color" && (
        <NumberField
          label="Color of player number"
          min={1}
          values={colors.flatMap((color) =>
            color.type === "player_color" ? [color.playerNum] : [],
          )}
          onChange={(playerNum) =>
            onChange({ type: "player_color", playerNum })
          }
        />
      )}
      {sharedType === "custom_color" && (
        <ColorStringInput
          label="Color"
          values={colors.flatMap((color) =>
            color.type === "custom_color" ? [color.color] : [],
          )}
          onChange={(value) => onChange({ type: "custom_color", color: value })}
        />
      )}
    </Stack>
  );
}

function ColorStringInput({
  label,
  values,
  onChange,
}: {
  label: string;
  values: ReadonlyArray<string>;
  onChange: (value: string) => void;
}) {
  const shared = getShared(values);
  return (
    <ColorInput
      key={shared ?? MIXED}
      label={label}
      defaultValue={shared ?? ""}
      placeholder={shared == null ? MIXED : undefined}
      format="hexa"
      onBlur={commitTextOnBlur(shared, onChange)}
    />
  );
}

function BooleanField({
  label,
  values,
  onChange,
}: {
  label: string;
  values: ReadonlyArray<boolean>;
  onChange: (value: boolean) => void;
}) {
  const shared = getShared(values);
  return (
    <Checkbox
      label={label}
      checked={shared === true}
      // shows a dash when mixed. clicking it turns all of them on
      indeterminate={shared == null}
      onChange={(event) => onChange(event.currentTarget.checked)}
    />
  );
}

function NumberField({
  label,
  min,
  max,
  values,
  disabled,
  onChange,
}: {
  label: string;
  min?: number;
  max?: number;
  values: ReadonlyArray<number>;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  const shared = getShared(values);
  // dragging and resizing can leave long decimals, so show at most one
  const shownValue = shared != null ? Math.round(shared * 10) / 10 : null;
  return (
    <NumberInput
      key={values.join(",")}
      label={label}
      min={min}
      max={max}
      defaultValue={shownValue ?? ""}
      placeholder={shared == null ? MIXED : undefined}
      decimalScale={1}
      disabled={disabled}
      // this only updates the main widget when the input is blurred, so we
      // aren't spamming the history with a million entries as the user types
      onBlur={(event) => {
        const typed = event.currentTarget.value;
        const newValue = Math.min(
          max ?? Infinity,
          Math.max(min ?? -Infinity, Number(typed)),
        );
        // compare to what was shown, so blurring without typing doesn't round
        // the real value
        if (
          typed !== "" &&
          Number.isFinite(newValue) &&
          newValue !== shownValue &&
          newValue !== shared
        ) {
          onChange(newValue);
        }
      }}
    />
  );
}
