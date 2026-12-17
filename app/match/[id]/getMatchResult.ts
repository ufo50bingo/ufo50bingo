import { BingosyncColor } from "@/app/color";
import { NewFeed } from "@/app/fetchFeed";
import { WinType } from "@/app/matches/matchUtil";
import BoardState, { BoardStateParams } from "./BoardState";

type TeamResult = {
  color: BingosyncColor;
  score: number;
  winType: null | WinType;
};

type ScoreInfo = {
  color: BingosyncColor;
  bingoTime: null | number;
  lockCount: number;
  dimCount: number;
  lastClaimTime: number;
};

export default function getMatchResult(
  feedWithoutMistakes: NewFeed,
  boardStateParams: BoardStateParams,
  initialDuration: number,
): Array<TeamResult> {
  const boardState = new BoardState(boardStateParams, initialDuration);
  // key is color/cell pair
  const markTimes = new Map<string, number>();
  const firstBingoTime = new Map<BingosyncColor, number>();
  for (const [feedIndex, item] of feedWithoutMistakes.entries()) {
    const didChange = boardState.apply(item);
    // color_mark check is not strictly necessary but it refines the type
    if (!didChange || item.type !== "color_mark") {
      continue;
    }
    if (!item.isClear) {
      const cell = boardState.getCell(item.squareIndex);
      markTimes.set(`${item.color}-${cell}`, feedIndex);
    }
    if (!boardState.hasBingo(item.color)) {
      firstBingoTime.delete(item.color);
    } else if (!firstBingoTime.has(item.color)) {
      firstBingoTime.set(item.color, feedIndex);
    }
  }

  const scoresByColor = new Map<BingosyncColor, ScoreInfo>();
  boardState.squares.forEach((colors, cell) => {
    const lastClaim = boardState.cells[cell].at(-1);
    const isLocked = colors.size > 0;
    const owners = isLocked
      ? colors
      : lastClaim != null
        ? [lastClaim.color]
        : [];
    for (const color of owners) {
      let score = scoresByColor.get(color);
      if (score == null) {
        score = {
          color,
          bingoTime: firstBingoTime.get(color) ?? null,
          lockCount: 0,
          dimCount: 0,
          lastClaimTime: 0,
        };
        scoresByColor.set(color, score);
      }
      if (isLocked) {
        score.lockCount += 1;
      } else {
        score.dimCount += 1;
      }
      score.lastClaimTime = Math.max(
        score.lastClaimTime,
        markTimes.get(`${color}-${cell}`)!,
      );
    }
  });

  const allScores = [...scoresByColor.values()];
  allScores.sort(
    (a, b) =>
      compareBingoTimes(a.bingoTime, b.bingoTime) ||
      b.lockCount - a.lockCount ||
      b.dimCount - a.dimCount ||
      a.lastClaimTime - b.lastClaimTime,
  );

  return allScores.map((score, index) => {
    let winType: null | WinType = null;
    if (index === 0) {
      const nextTeam = allScores.at(1);
      if (score.bingoTime != null) {
        winType = "Bingo";
      } else if (
        nextTeam != null &&
        nextTeam.lockCount === score.lockCount &&
        nextTeam.dimCount === score.dimCount
      ) {
        winType = "Tiebreak";
      } else {
        winType = "Majority";
      }
    }
    return { color: score.color, score: score.lockCount, winType };
  });
}

function compareBingoTimes(a: null | number, b: null | number): number {
  if (a != null && b != null) {
    return a - b;
  } else if (a != null) {
    return -1;
  } else if (b != null) {
    return 1;
  }
  return 0;
}
