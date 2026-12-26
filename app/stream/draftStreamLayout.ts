import type { Difficulty } from "../goals";
import { CENTERED } from "../layout/widgetInfo";
import type { Widget } from "../layout/widgetTypes";
import { BUILT_IN_ICON_SETS } from "../room/[id]/cast/iconSets";
import type { SoundChoices } from "../room/[id]/common/NotificationsSection";

export const MIN_CANVAS_SIZE = 1;
export const MAX_CANVAS_SIZE = 3840;

export type StreamLayout = {
  id: null | number;
  creatorId: number;
  name: string;
  width: number;
  height: number;
  backgroundImageUrl: null | string;
  // otherwise it's only shown in the editor
  showBackgroundOnStream: boolean;
  isPublished: boolean;
  widgets: ReadonlyArray<Widget>;
  settings: StreamLayoutSettings;
};

export type StreamLayoutSettings = {
  sounds: SoundChoices;
  display: DisplaySettings;
  previewMatchId: null | number;
  previewBoardSize: { rows: number; cols: number };
};

export type DisplaySettings = {
  shortenGoals: boolean;
  shouldSplitGameName: boolean;
  shownDifficulties: ReadonlyArray<Difficulty>;
  // falls back to the match's first icon set if it doesn't have this one
  iconSet: string;
};

export const DEFAULT_LAYOUT_SETTINGS: StreamLayoutSettings = {
  sounds: { pause: "Alarm 1", square: "Chime 1", chat: "Chime 2" },
  display: {
    shortenGoals: false,
    shouldSplitGameName: true,
    shownDifficulties: ["easy", "veryhard", "general"],
    iconSet: BUILT_IN_ICON_SETS[0],
  },
  previewMatchId: null,
  previewBoardSize: { rows: 5, cols: 5 },
};

const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 1080;
const SIDE_WIDTH = 380;
const SIDE_MARGIN = 60;
const WHITE = { type: "custom_color", color: "#ffffff" } as const;

function getPlayerWidgets(
  playerNum: number,
  isLeft: boolean,
): ReadonlyArray<Widget> {
  const left = isLeft ? SIDE_MARGIN : CANVAS_WIDTH - SIDE_MARGIN - SIDE_WIDTH;
  const color = { type: "player_color", playerNum } as const;
  const text = { font: "default", canShrink: true, minSize: 8 } as const;
  const generals = Array.from({ length: 6 }, (_, index): Widget => ({
    id: `p${playerNum}-general-${index + 1}`,
    type: "general_icon",
    x: left + (index % 3) * 130,
    y: 360 + Math.floor(index / 3) * 130,
    z: 0,
    width: 110,
    height: 110,
    font: "default",
    playerNum,
    generalNumber: index + 1,
    hasInsetCount: true,
  }));
  const recentGames = Array.from({ length: 4 }, (_, index): Widget => ({
    id: `p${playerNum}-recent-${index + 1}`,
    type: "recent_game",
    x: left + index * 95,
    y: 640,
    z: 0,
    width: 75,
    height: 85,
    font: "default",
    playerNum,
    recentGameNumber: index + 1,
    hasDefaultTimer: true,
  }));
  return [
    {
      id: `p${playerNum}-name`,
      type: "player_name",
      x: left,
      y: 90,
      z: 0,
      width: SIDE_WIDTH,
      height: 60,
      ...text,
      ...CENTERED,
      defaultSize: 40,
      color,
      playerNum,
      allowCustomName: true,
    },
    {
      id: `p${playerNum}-pronouns`,
      type: "player_pronouns",
      x: left,
      y: 150,
      z: 0,
      width: SIDE_WIDTH,
      height: 40,
      ...text,
      ...CENTERED,
      defaultSize: 24,
      color: WHITE,
      playerNum,
    },
    {
      id: `p${playerNum}-score`,
      type: "player_score",
      x: left + (SIDE_WIDTH - 120) / 2,
      y: 210,
      z: 0,
      width: 120,
      height: 120,
      ...text,
      ...CENTERED,
      defaultSize: 72,
      color: WHITE,
      playerNum,
      hasDefaultBackground: true,
      showTiebreaker: true,
    },
    ...generals,
    ...recentGames,
  ];
}

export const DRAFT_STREAM_LAYOUT: StreamLayout = {
  id: 0,
  creatorId: 0,
  name: "Draft layout",
  width: CANVAS_WIDTH,
  height: CANVAS_HEIGHT,
  backgroundImageUrl: null,
  showBackgroundOnStream: true,
  isPublished: false,
  settings: DEFAULT_LAYOUT_SETTINGS,
  widgets: [
    {
      id: "match-timer",
      type: "match_timer",
      x: (CANVAS_WIDTH - 400) / 2,
      y: 10,
      z: 0,
      width: 400,
      height: 70,
      font: "default",
      defaultSize: 56,
      canShrink: true,
      minSize: 8,
      ...CENTERED,
      color: WHITE,
      showStart: true,
    },
    {
      id: "board",
      type: "board",
      x: (CANVAS_WIDTH - 1000) / 2,
      y: 90,
      z: 0,
      width: 1000,
      height: 900,
      font: "default",
      defaultSize: 28,
      canShrink: true,
      minSize: 10,
      color: WHITE,
      squarePadding: 5,
      borderWidth: 1,
      borderColor: "#424242",
      blankSquareColor: "#181818",
      difficultyTagSize: null,
    },
    ...getPlayerWidgets(1, true),
    ...getPlayerWidgets(2, false),
  ],
};
