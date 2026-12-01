import { BingosyncColor } from "../color";
import getDefaultDifficultyCounts from "../createboard/getDefaultDifficultyCounts";
import type { FullParsedGame, NewFeedItem } from "../fetchFeed";
import ufoGenerator from "../generator/ufoGenerator";
import { ORDERED_PROPER_GAMES } from "../goals";
import { STANDARD_UFO_HASH } from "../pastaHashes.generated";
import { STANDARD_UFO } from "../pastas/standardUfo";

const PLAYER_1 = 1;
const PLAYER_2 = 2;
const GAME_COUNT = 6;
const MARK_COUNT = 4;
const GAME_SECONDS = [247, 361, 193, 318, 412, 266];

export default function createSampleGame(
  rows: number,
  cols: number,
): FullParsedGame {
  const squareNames = getBoard(rows, cols);
  const start = Date.now() / 1000 - 60 * 60;
  const players = [
    { userId: PLAYER_1, color: "red" },
    { userId: PLAYER_2, color: "blue" },
  ] as const;
  const events: Array<NewFeedItem> = [];
  players.forEach(({ userId, color }, playerIndex) => {
    let time = start;
    for (let gameIndex = 0; gameIndex < GAME_COUNT; gameIndex++) {
      events.push(
        getCurrentGame(userId, 2 * gameIndex + playerIndex + 1, time),
      );
      // offset so the players finish games at different times
      time += GAME_SECONDS[(gameIndex + playerIndex * 3) % GAME_SECONDS.length];
      const squareIndex = 2 * gameIndex + playerIndex;
      if (gameIndex < MARK_COUNT && squareIndex < squareNames.length) {
        events.push(getMark(userId, color, squareIndex, time));
      }
    }
  });
  events.sort((a, b) => a.time - b.time);
  const end = Math.max(...events.map((event) => event.time)) + 43;
  const feed: ReadonlyArray<NewFeedItem> = [
    getMember(PLAYER_1, "Player 1", "red", start - 2),
    getMember(PLAYER_2, "Player 2", "blue", start - 1),
    {
      type: "timer_event",
      userId: PLAYER_1,
      time: start,
      event: "start",
      duration: null,
    },
    ...events,
    { type: "end_game", userId: PLAYER_1, time: end },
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
      leagueGame: null,
      vod: null,
      pastaId: STANDARD_UFO_HASH,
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

function getBoard(rows: number, cols: number) {
  try {
    return ufoGenerator(
      {
        ...STANDARD_UFO,
        category_counts: getDefaultDifficultyCounts(STANDARD_UFO, rows, cols),
      },
      rows,
      cols,
    );
  } catch {
    // there aren't enough goals for huge boards, so repeat a normal board
    const board = ufoGenerator(STANDARD_UFO, 5, 5);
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
  subcategoryId: number,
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
