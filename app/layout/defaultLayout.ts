import { DEFAULT_LAYOUT_SETTINGS } from "../stream/draftStreamLayout";
import { CENTERED } from "./widgetInfo";
import type { StreamLayout } from "../stream/draftStreamLayout";
import type { Widget } from "./widgetTypes";

export type NewLayoutOptions = {
  name: string;
  canvasWidth: number;
  canvasHeight: number;
  rows: number;
  cols: number;
  hasGenerals: boolean;
  hasRecentGames: boolean;
};

export const DEFAULT_CANVAS_WIDTH = 1920;
export const DEFAULT_CANVAS_HEIGHT = 1080;

const SQUARE_WIDTH = 105;
const SQUARE_HEIGHT = 95;
const WIDE_COLUMN_WIDTH = 118;
const COLUMN_WIDTH = 80;
const ICON_SIZE = 62;
const WIDE_SCORE_WIDTH = 100;
const COUNT_WIDTH = 29;
const COUNT_GAP = 8;
const RECENT_GAME_WIDTH = 60;
const RECENT_GAME_HEIGHT = 68;

const NAME_WIDTH = 400;
const MIN_NAME_WIDTH = 200;
const NAME_HEIGHT = 60;
const PRONOUNS_HEIGHT = 40;
const TIMER_WIDTH = 400;
const TIMER_HEIGHT = 100;

const TEXT = { font: "default", canShrink: true, minSize: 8 } as const;
const WHITE = { type: "custom_color", color: "#ffffffff" } as const;
const CAST_TEXT = { type: "custom_color", color: "#c9c9c9" } as const;

export function createNewLayout(options: NewLayoutOptions): StreamLayout {
  return {
    id: null,
    creatorId: 0,
    name: options.name,
    width: options.canvasWidth,
    height: options.canvasHeight,
    backgroundImageUrl: null,
    showBackgroundOnStream: true,
    isPublished: false,
    widgets: createDefaultWidgets(options),
    settings: {
      ...DEFAULT_LAYOUT_SETTINGS,
      previewBoardSize: { rows: options.rows, cols: options.cols },
    },
  };
}

// board at bottom middle with icons and scores to the sides
function createDefaultWidgets({
  canvasWidth,
  canvasHeight,
  rows,
  cols,
  hasGenerals,
  hasRecentGames,
}: NewLayoutOptions): ReadonlyArray<Widget> {
  const mainColumnWidth = hasGenerals ? WIDE_COLUMN_WIDTH : COLUMN_WIDTH;
  const outerColumnWidth = hasGenerals && hasRecentGames ? COLUMN_WIDTH : 0;
  // shrink everything if the cast view's sizes don't fit below the timer
  const scale = Math.min(
    1,
    (canvasHeight - TIMER_HEIGHT) / (rows * SQUARE_HEIGHT),
    (canvasWidth - 2 * MIN_NAME_WIDTH) /
      (cols * SQUARE_WIDTH + 2 * (mainColumnWidth + outerColumnWidth)),
  );
  const boardWidth = Math.round(cols * SQUARE_WIDTH * scale);
  const boardHeight = Math.round(rows * SQUARE_HEIGHT * scale);
  const boardX = Math.round((canvasWidth - boardWidth) / 2);
  const boardY = canvasHeight - boardHeight;
  const nameY = Math.min(boardY, canvasHeight - NAME_HEIGHT - PRONOUNS_HEIGHT);

  function getCellY(cellIndex: number, cellCount: number, height: number) {
    const cellHeight = boardHeight / cellCount;
    return Math.round(
      boardY + cellHeight * cellIndex + (cellHeight - height) / 2,
    );
  }
  function getItemScale(cellCount: number, height: number) {
    return Math.min(scale, boardHeight / cellCount / height);
  }

  function getPlayerWidgets(
    playerNum: number,
    isLeft: boolean,
  ): ReadonlyArray<Widget> {
    const color = { type: "player_color", playerNum } as const;
    const mainWidth = mainColumnWidth * scale;
    const outerWidth = outerColumnWidth * scale;
    const mainX = isLeft ? boardX - mainWidth : boardX + boardWidth;
    const outerX = isLeft ? mainX - outerWidth : mainX + mainWidth;
    const [sideStart, sideEnd] = isLeft
      ? [0, Math.min(mainX, outerX)]
      : [Math.max(mainX + mainWidth, outerX + outerWidth), canvasWidth];
    const nameWidth = Math.min(NAME_WIDTH, sideEnd - sideStart);
    const textX = Math.round((sideStart + sideEnd - nameWidth) / 2);

    const mainCellCount = 1 + (hasGenerals ? rows : hasRecentGames ? rows : 0);
    const iconScale = getItemScale(mainCellCount, ICON_SIZE);
    const iconSize = ICON_SIZE * iconScale;
    const scoreWidth = (hasGenerals ? WIDE_SCORE_WIDTH : ICON_SIZE) * iconScale;

    const countWidth = COUNT_WIDTH * iconScale;
    const countGap = COUNT_GAP * iconScale;
    const generalRowWidth = iconSize + countGap + countWidth;
    const generalRowX = mainX + (mainWidth - generalRowWidth) / 2;
    const iconX = Math.round(
      isLeft ? generalRowX : generalRowX + countWidth + countGap,
    );
    const countX = Math.round(
      isLeft ? generalRowX + iconSize + countGap : generalRowX,
    );
    const generals = !hasGenerals
      ? []
      : Array.from({ length: rows }, (_, index): ReadonlyArray<Widget> => {
          const y = getCellY(index + 1, mainCellCount, iconSize);
          return [
            {
              id: `p${playerNum}-general-${index + 1}`,
              type: "general_icon",
              x: iconX,
              y,
              z: 0,
              width: iconSize,
              height: iconSize,
              font: "default",
              playerNum,
              generalNumber: index + 1,
              hasInsetCount: false,
            },
            {
              id: `p${playerNum}-general-count-${index + 1}`,
              type: "general_count",
              x: countX,
              y,
              z: 0,
              width: countWidth,
              height: iconSize,
              ...TEXT,
              ...CENTERED,
              defaultSize: 44 * iconScale,
              color: WHITE,
              playerNum,
              generalNumber: index + 1,
            },
          ];
        }).flat();

    // in the main column below the score, unless generals are there
    const [recentGamesX, recentGamesWidth, recentGameCount, firstCell] =
      hasGenerals
        ? [outerX, outerWidth, rows + 1, 0]
        : [mainX, mainWidth, rows, 1];
    const recentGameCellCount = hasGenerals ? rows + 1 : mainCellCount;
    const recentGameScale = getItemScale(
      recentGameCellCount,
      RECENT_GAME_HEIGHT,
    );
    const recentGameWidth = RECENT_GAME_WIDTH * recentGameScale;
    const recentGameHeight = RECENT_GAME_HEIGHT * recentGameScale;
    const recentGames = !hasRecentGames
      ? []
      : Array.from({ length: recentGameCount }, (_, index): Widget => ({
          id: `p${playerNum}-recent-game-${index + 1}`,
          type: "recent_game",
          x: Math.round(
            recentGamesX + (recentGamesWidth - recentGameWidth) / 2,
          ),
          y: getCellY(index + firstCell, recentGameCellCount, recentGameHeight),
          z: 0,
          width: recentGameWidth,
          height: recentGameHeight,
          font: "default",
          playerNum,
          recentGameNumber: index + 1,
          hasDefaultTimer: true,
        }));

    return [
      {
        id: `p${playerNum}-name`,
        type: "player_name",
        x: textX,
        y: nameY,
        z: 0,
        width: nameWidth,
        height: NAME_HEIGHT,
        ...TEXT,
        ...CENTERED,
        defaultSize: 40,
        color,
        playerNum,
        allowCustomName: true,
      },
      {
        id: `p${playerNum}-pronouns`,
        type: "player_pronouns",
        x: textX,
        y: nameY + NAME_HEIGHT,
        z: 0,
        width: nameWidth,
        height: PRONOUNS_HEIGHT,
        ...TEXT,
        ...CENTERED,
        defaultSize: 28,
        color,
        playerNum,
      },
      {
        id: `p${playerNum}-score`,
        type: "player_score",
        x: Math.round(mainX + (mainWidth - scoreWidth) / 2),
        y: getCellY(0, mainCellCount, iconSize),
        z: 0,
        width: scoreWidth,
        height: iconSize,
        ...TEXT,
        ...CENTERED,
        defaultSize: 44 * iconScale,
        color: WHITE,
        playerNum,
        hasDefaultBackground: true,
        showTiebreaker: true,
      },
      ...generals,
      ...recentGames,
    ];
  }

  return [
    {
      id: "match-timer",
      type: "match_timer",
      x: (canvasWidth - TIMER_WIDTH) / 2,
      y: 0,
      z: 0,
      width: TIMER_WIDTH,
      height: TIMER_HEIGHT,
      ...TEXT,
      ...CENTERED,
      defaultSize: 64,
      color: CAST_TEXT,
      showStart: true,
    },
    {
      id: "board",
      type: "board",
      x: boardX,
      y: boardY,
      z: 0,
      width: boardWidth,
      height: boardHeight,
      ...TEXT,
      // Board's default sizes
      defaultSize: 14 * scale,
      minSize: 9.1 * scale,
      color: WHITE,
      squarePadding: 5,
      borderWidth: 1,
      borderColor: "#424242",
      blankSquareColor: "#181818",
      difficultyTagSize: null,
    },
    ...getPlayerWidgets(1, true),
    ...getPlayerWidgets(2, false),
  ];
}
