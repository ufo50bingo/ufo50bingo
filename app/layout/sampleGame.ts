import { BingosyncColor } from "../color";
import getDefaultDifficultyCounts from "../createboard/getDefaultDifficultyCounts";
import type { FullParsedGame, NewFeedItem } from "../fetchFeed";
import ufoGenerator from "../generator/ufoGenerator";
import { ORDERED_PROPER_GAMES } from "../goals";
import { STANDARD_UFO_HASH } from "../pastaHashes.generated";
import { STANDARD_UFO } from "../pastas/standardUfo";

const PLAYER_COLORS: ReadonlyArray<BingosyncColor> = [
  "red",
  "blue",
  "green",
  "orange",
  "purple",
  "teal",
  "pink",
  "yellow",
];
// only the first players mark squares on the board
const MARKING_PLAYER_COUNT = 2;
const GAME_COUNT = 6;
const MARK_COUNT = 4;
const GAME_SECONDS = [247, 361, 193, 318, 412, 266];

export default function createSampleGame(
  rows: number,
  cols: number,
): FullParsedGame {
  const squareNames = getBoard(rows, cols);
  const start = Date.now() / 1000 - 60 * 60;
  const events: Array<NewFeedItem> = [];
  PLAYER_COLORS.forEach((color, playerIndex) => {
    const userId = playerIndex + 1;
    let time = start;
    for (let gameIndex = 0; gameIndex < GAME_COUNT; gameIndex++) {
      events.push(
        getCurrentGame(userId, getSubcategoryId(playerIndex, gameIndex), time),
      );
      // offset so the players finish games at different times
      time += GAME_SECONDS[(gameIndex + playerIndex * 3) % GAME_SECONDS.length];
      const squareIndex = 2 * gameIndex + playerIndex;
      if (
        playerIndex < MARKING_PLAYER_COUNT &&
        gameIndex < MARK_COUNT &&
        squareIndex < squareNames.length
      ) {
        events.push(getMark(userId, color, squareIndex, time));
      }
    }
    // the other players aren't in a game, so their games don't highlight the
    // board
    if (playerIndex >= MARKING_PLAYER_COUNT) {
      events.push(getCurrentGame(userId, null, time));
    }
  });
  events.sort((a, b) => a.time - b.time);
  const end = Math.max(...events.map((event) => event.time)) + 43;
  const feed: ReadonlyArray<NewFeedItem> = [
    // joining in order puts the players in order
    ...PLAYER_COLORS.map((color, playerIndex) =>
      getMember(
        playerIndex + 1,
        `Player ${playerIndex + 1}`,
        color,
        start - PLAYER_COLORS.length + playerIndex,
      ),
    ),
    {
      type: "timer_event",
      userId: 1,
      time: start,
      event: "start",
      duration: null,
    },
    ...events,
    { type: "end_game", userId: 1, time: end },
  ];
  return {
    game: {
      id: 0,
      rows,
      cols,
      name: "Sample match",
      variant: "Standard",
      dateCreated: start,
      creatorId: null,
      isCustom: false,
      isDraft: false,
      isLockout: true,
      layers: 1,
      layerRevealSeconds: 0,
      leagueGame: null,
      vod: null,
      pastaId: STANDARD_UFO_HASH,
      initialDuration: -120,
    },
    squares: squareNames.map((name, index) => ({ goalId: index + 1, name })),
    feed,
    fetchedPasta: null,
    subcategories: ORDERED_PROPER_GAMES.map((name, index) => ({
      subcategoryId: index + 1,
      name,
    })),
  };
}

// every player plays different games. the first two alternate through the
// first games, and the rest follow in blocks
function getSubcategoryId(playerIndex: number, gameIndex: number): number {
  if (playerIndex < 2) {
    return 2 * gameIndex + playerIndex + 1;
  }
  return 2 * GAME_COUNT + (playerIndex - 2) * GAME_COUNT + gameIndex + 1;
}

function getBoard(rows: number, cols: number) {
  try {
    return ufoGenerator(STANDARD_UFO, rows, cols, [
      getDefaultDifficultyCounts(STANDARD_UFO, rows, cols),
    ]);
  } catch {
    // there aren't enough goals for huge boards, so repeat a normal board
    const board = ufoGenerator(STANDARD_UFO, 5, 5, [
      STANDARD_UFO.category_counts,
    ]);
    return Array.from(
      { length: rows * cols },
      (_, index) => board[index % board.length],
    );
  }
}

function getMember(
  userId: number,
  name: string,
  playerColor: BingosyncColor,
  time: number,
): NewFeedItem {
  return {
    type: "member",
    userId,
    time,
    playerColor,
    isInvite: false,
    name,
    overrideName: null,
    image: null,
    pronouns: "they/them",
  };
}

function getCurrentGame(
  userId: number,
  subcategoryId: null | number,
  time: number,
): NewFeedItem {
  return { type: "current_subcategory", userId, time, subcategoryId };
}

function getMark(
  userId: number,
  color: BingosyncColor,
  squareIndex: number,
  time: number,
): NewFeedItem {
  return {
    type: "color_mark",
    userId,
    color,
    squareIndex,
    time,
    isClear: false,
  };
}
