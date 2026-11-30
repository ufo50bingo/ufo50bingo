import { getColorHex } from "../color";
import type { Widget } from "./widgetTypes";

export const DEFAULT_CANVAS_WIDTH = 1920;
export const DEFAULT_CANVAS_HEIGHT = 1080;

const BOARD_WIDTH = 105 * 5;
const BOARD_HEIGHT = 95 * 5;
const BOARD_X = Math.round((DEFAULT_CANVAS_WIDTH - BOARD_WIDTH) / 2);
const BOARD_Y = DEFAULT_CANVAS_HEIGHT - BOARD_HEIGHT;
const GENERALS_COLUMN_WIDTH = 118;
const RECENT_GAMES_COLUMN_WIDTH = 80;
const GENERAL_COUNT = 5;
const RECENT_GAME_COUNT = 6;
const SCORE_WIDTH = 100;
const SQUARE_SIZE = 62;
const COUNT_WIDTH = 29;
const COUNT_GAP = 8;
const RECENT_GAME_WIDTH = 60;
const RECENT_GAME_HEIGHT = 68;

const NAME_WIDTH = 400;
const NAME_HEIGHT = 60;
const PRONOUNS_HEIGHT = 40;
const TIMER_WIDTH = 400;
const TIMER_HEIGHT = 100;

const TEXT = { font: "default", canShrink: true, minSize: 8 } as const;
const WHITE = { type: "custom_color", color: "#ffffffff" } as const;
const RED = { type: "custom_color", color: getColorHex("red") } as const;

function getCellY(cellIndex: number, cellCount: number, height: number) {
  const cellHeight = BOARD_HEIGHT / cellCount;
  return Math.round(
    BOARD_Y + cellHeight * cellIndex + (cellHeight - height) / 2,
  );
}

function getPlayerWidgets(
  playerNum: number,
  isLeft: boolean,
): ReadonlyArray<Widget> {
  const color = { type: "player_color", playerNum } as const;
  const generalsX = isLeft
    ? BOARD_X - GENERALS_COLUMN_WIDTH
    : BOARD_X + BOARD_WIDTH;
  const recentGamesX = isLeft
    ? generalsX - RECENT_GAMES_COLUMN_WIDTH
    : generalsX + GENERALS_COLUMN_WIDTH;
  const [sideStart, sideEnd] = isLeft
    ? [0, recentGamesX]
    : [recentGamesX + RECENT_GAMES_COLUMN_WIDTH, DEFAULT_CANVAS_WIDTH];
  const textX = Math.round((sideStart + sideEnd - NAME_WIDTH) / 2);

  const generalRowWidth = SQUARE_SIZE + COUNT_GAP + COUNT_WIDTH;
  const generalRowX = generalsX + (GENERALS_COLUMN_WIDTH - generalRowWidth) / 2;
  const iconX = Math.round(
    isLeft ? generalRowX : generalRowX + COUNT_WIDTH + COUNT_GAP,
  );
  const countX = Math.round(
    isLeft ? generalRowX + SQUARE_SIZE + COUNT_GAP : generalRowX,
  );
  const generalCellCount = GENERAL_COUNT + 1;

  const generals = Array.from(
    { length: GENERAL_COUNT },
    (_, index): ReadonlyArray<Widget> => {
      const y = getCellY(index + 1, generalCellCount, SQUARE_SIZE);
      return [
        {
          id: `p${playerNum}-general-${index + 1}`,
          type: "general_icon",
          x: iconX,
          y,
          z: 0,
          width: SQUARE_SIZE,
          height: SQUARE_SIZE,
          font: "default",
          playerNum,
          generalNumber: index + 1,
          hasInsetCount: false,
          iconSet: "WinnerBit",
        },
        {
          id: `p${playerNum}-general-count-${index + 1}`,
          type: "general_count",
          x: countX,
          y,
          z: 0,
          width: COUNT_WIDTH,
          height: SQUARE_SIZE,
          ...TEXT,
          defaultSize: 44,
          color: WHITE,
          playerNum,
          generalNumber: index + 1,
        },
      ];
    },
  ).flat();

  const recentGames = Array.from(
    { length: RECENT_GAME_COUNT },
    (_, index): Widget => ({
      id: `p${playerNum}-recent-game-${index + 1}`,
      type: "recent_game",
      x: Math.round(
        recentGamesX + (RECENT_GAMES_COLUMN_WIDTH - RECENT_GAME_WIDTH) / 2,
      ),
      y: getCellY(index, RECENT_GAME_COUNT, RECENT_GAME_HEIGHT),
      z: 0,
      width: RECENT_GAME_WIDTH,
      height: RECENT_GAME_HEIGHT,
      font: "default",
      playerNum,
      recentGameNumber: index + 1,
      hasDefaultTimer: true,
    }),
  );

  return [
    {
      id: `p${playerNum}-name`,
      type: "player_name",
      x: textX,
      y: BOARD_Y,
      z: 0,
      width: NAME_WIDTH,
      height: NAME_HEIGHT,
      ...TEXT,
      defaultSize: 40,
      color,
      playerNum,
      allowCustomName: true,
    },
    {
      id: `p${playerNum}-pronouns`,
      type: "player_pronouns",
      x: textX,
      y: BOARD_Y + NAME_HEIGHT,
      z: 0,
      width: NAME_WIDTH,
      height: PRONOUNS_HEIGHT,
      ...TEXT,
      defaultSize: 28,
      color,
      playerNum,
    },
    {
      id: `p${playerNum}-score`,
      type: "player_score",
      x: Math.round(generalsX + (GENERALS_COLUMN_WIDTH - SCORE_WIDTH) / 2),
      y: getCellY(0, generalCellCount, SQUARE_SIZE),
      z: 0,
      width: SCORE_WIDTH,
      height: SQUARE_SIZE,
      ...TEXT,
      defaultSize: 44,
      color: WHITE,
      playerNum,
      hasDefaultBackground: true,
      showTiebreaker: true,
    },
    ...generals,
    ...recentGames,
  ];
}

// the layout editor's starting widgets when it isn't editing a saved layout
export const DEFAULT_WIDGETS: ReadonlyArray<Widget> = [
  {
    id: "match-timer",
    type: "match_timer",
    x: (DEFAULT_CANVAS_WIDTH - TIMER_WIDTH) / 2,
    y: 0,
    z: 0,
    width: TIMER_WIDTH,
    height: TIMER_HEIGHT,
    ...TEXT,
    defaultSize: 64,
    color: RED,
    showStart: true,
  },
  {
    id: "board",
    type: "board",
    x: BOARD_X,
    y: BOARD_Y,
    z: 0,
    width: BOARD_WIDTH,
    height: BOARD_HEIGHT,
    ...TEXT,
    // Board's default sizes
    defaultSize: 14,
    minSize: 9.1,
    color: WHITE,
    squarePadding: 5,
    borderWidth: 1,
    borderColor: "#424242",
    blankSquareColor: "#181818",
  },
  ...getPlayerWidgets(1, true),
  ...getPlayerWidgets(2, false),
];
