import zod from "zod";
import { SOUNDS } from "../room/[id]/common/sounds";
import type { Sound } from "../room/[id]/common/sounds";
import { LAYOUT_FONT_OPTIONS } from "../font/fontOptions";
import { ORDERED_DIFFICULTY } from "../goals";
import type { LayoutFont } from "../font/fontOptions";
import { MAX_CANVAS_SIZE, MIN_CANVAS_SIZE } from "../stream/draftStreamLayout";
import type { StreamLayout } from "../stream/draftStreamLayout";
import type { Widget } from "./widgetTypes";
import { FEED_EVENT_TYPES } from "./feedEventTypes";

export const MAX_LAYOUT_NAME_LENGTH = 100;
const MAX_WIDGETS = 500;
const MAX_TEXT_LENGTH = 1000;
const MAX_URL_LENGTH = 2000;
const MAX_BOARD_SIZE = 15;

const shortString = zod.string().max(100);

const font = zod.custom<LayoutFont>(
  (value) =>
    typeof value === "string" &&
    (LAYOUT_FONT_OPTIONS as ReadonlyArray<string>).includes(value),
);

const base = {
  id: shortString,
  x: zod.number(),
  y: zod.number(),
  z: zod.number(),
  width: zod.number().nonnegative(),
  height: zod.number().nonnegative(),
};

const canShrinkFont = {
  font,
  defaultSize: zod.number().positive(),
  canShrink: zod.boolean(),
  minSize: zod.number().positive(),
};

const hasColor = {
  color: zod.discriminatedUnion("type", [
    zod.strictObject({
      type: zod.literal("player_color"),
      playerNum: zod.int().positive(),
    }),
    zod.strictObject({
      type: zod.literal("custom_color"),
      color: shortString,
    }),
  ]),
};

const hasTextAlign = {
  horizontalAlign: zod.enum(["left", "center", "right"]),
  verticalAlign: zod.enum(["top", "center", "bottom"]),
  paddingLeft: zod.number().nonnegative(),
  paddingRight: zod.number().nonnegative(),
  paddingTop: zod.number().nonnegative(),
  paddingBottom: zod.number().nonnegative(),
};

const playerNum = zod.int().positive();

const widget: zod.ZodType<Widget> = zod.discriminatedUnion("type", [
  zod.strictObject({
    ...base,
    font,
    type: zod.literal("recent_game"),
    playerNum,
    recentGameNumber: zod.int().positive(),
    hasDefaultTimer: zod.boolean(),
  }),
  zod.strictObject({
    ...base,
    ...canShrinkFont,
    ...hasColor,
    ...hasTextAlign,
    type: zod.literal("recent_game_timer"),
    playerNum,
    recentGameNumber: zod.int().positive(),
  }),
  zod.strictObject({
    ...base,
    ...canShrinkFont,
    ...hasColor,
    ...hasTextAlign,
    type: zod.literal("match_timer"),
    showStart: zod.boolean(),
  }),
  zod.strictObject({
    ...base,
    ...canShrinkFont,
    ...hasColor,
    type: zod.literal("board"),
    squarePadding: zod.number().nonnegative(),
    borderWidth: zod.number().nonnegative(),
    borderColor: shortString,
    blankSquareColor: shortString,
    difficultyTagSize: zod.number().positive().nullable(),
  }),
  zod.strictObject({
    ...base,
    ...canShrinkFont,
    ...hasColor,
    ...hasTextAlign,
    type: zod.literal("player_score"),
    playerNum,
    hasDefaultBackground: zod.boolean(),
    showTiebreaker: zod.boolean(),
  }),
  zod.strictObject({
    ...base,
    font,
    type: zod.literal("general_icon"),
    playerNum,
    generalNumber: zod.int().positive(),
    hasInsetCount: zod.boolean(),
  }),
  zod.strictObject({
    ...base,
    ...canShrinkFont,
    ...hasColor,
    ...hasTextAlign,
    type: zod.literal("general_count"),
    playerNum,
    generalNumber: zod.int().positive(),
  }),
  zod.strictObject({
    ...base,
    ...canShrinkFont,
    ...hasColor,
    ...hasTextAlign,
    type: zod.literal("player_pronouns"),
    playerNum,
  }),
  zod.strictObject({
    ...base,
    ...canShrinkFont,
    ...hasColor,
    ...hasTextAlign,
    type: zod.literal("player_name"),
    playerNum,
    allowCustomName: zod.boolean(),
  }),
  zod.strictObject({
    ...base,
    ...canShrinkFont,
    ...hasColor,
    ...hasTextAlign,
    type: zod.literal("plain_text"),
    text: zod.string().max(MAX_TEXT_LENGTH),
    borderWidth: zod.number().nonnegative(),
    borderColor: shortString,
  }),
  zod.strictObject({
    ...base,
    font,
    defaultSize: zod.number().positive(),
    type: zod.literal("feed"),
    borderWidth: zod.number().nonnegative(),
    borderColor: shortString,
    backgroundColor: shortString,
    hiddenEventTypes: zod.array(zod.enum(FEED_EVENT_TYPES)),
    timeFormat: zod.enum(["absolute", "relative"]),
  }),
]);

const sound = zod
  .enum(Object.keys(SOUNDS) as [Sound, ...Array<Sound>])
  .nullable();

const canvasSize = zod.int().min(MIN_CANVAS_SIZE).max(MAX_CANVAS_SIZE);

// for checking layouts that come from the client before saving them
export const LAYOUT_SCHEMA: zod.ZodType<StreamLayout> = zod.strictObject({
  id: zod.int().positive().nullable(),
  creatorId: zod.int(),
  name: zod.string().trim().min(1).max(MAX_LAYOUT_NAME_LENGTH),
  width: canvasSize,
  height: canvasSize,
  backgroundImageUrl: zod
    .url({ protocol: /^https?$/ })
    .max(MAX_URL_LENGTH)
    .nullable(),
  showBackgroundOnStream: zod.boolean(),
  isPublished: zod.boolean(),
  widgets: zod.array(widget).max(MAX_WIDGETS),
  settings: zod.strictObject({
    sounds: zod.strictObject({
      pause: sound,
      square: sound,
      chat: sound,
    }),
    display: zod.strictObject({
      shortenGoals: zod.boolean(),
      shouldSplitGameName: zod.boolean(),
      shownDifficulties: zod.array(zod.enum(ORDERED_DIFFICULTY)),
      iconSet: shortString,
    }),
    previewMatchId: zod.int().positive().nullable(),
    previewBoardSize: zod.strictObject({
      rows: zod.int().min(1).max(MAX_BOARD_SIZE),
      cols: zod.int().min(1).max(MAX_BOARD_SIZE),
    }),
  }),
});
