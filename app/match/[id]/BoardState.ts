import { BingosyncColor } from "@/app/color";
import { FeedColorMark, NewFeed, NewFeedItem } from "@/app/fetchFeed";
import getBingoLines from "@/app/generator/getBingoLines";
import { MatchClock } from "./MatchClock";

export interface BoardStateParams {
  rows: number;
  cols: number;
  isLockout: boolean;
  layers: number;
  layerRevealSeconds: number;
}

export type Claim = {
  color: BingosyncColor;
  goalIndex: number;
  clockValue: number;
};

export type CellView = {
  // the goal shown in the cell
  goalIndex: number;
  color: null | BingosyncColor;
  isDimmed: boolean;
  isLocked: boolean;
  // seconds the clock must run before the next layer appears, or null if it
  // isn't waiting to appear
  secondsUntilReveal: null | number;
};

export default class BoardState {
  rows: number;
  cols: number;
  isLockout: boolean;
  layers: number;
  layerRevealSeconds: number;
  // for layered games, only the locked color is included here
  squares: Array<Set<BingosyncColor>>;
  // track claims on each square in layered games
  cells: Array<Array<Claim>>;
  lastMarks: Array<null | FeedColorMark>;
  lines: ReadonlyArray<ReadonlyArray<number>>;
  clock: MatchClock;

  constructor(
    { rows, cols, isLockout, layers, layerRevealSeconds }: BoardStateParams,
    initialDuration: number,
  ) {
    this.rows = rows;
    this.cols = cols;
    this.isLockout = isLockout;
    this.layers = isLockout ? layers : 1;
    this.layerRevealSeconds = layerRevealSeconds;
    const allLines = getBingoLines(rows, cols);
    this.lines = allLines.rowsAndCols.concat(allLines.diagonals);
    this.squares = Array(rows * cols)
      .fill(null)
      .map((_) => new Set());
    this.cells = Array(rows * cols)
      .fill(null)
      .map((_) => []);
    this.lastMarks = Array(rows * cols).fill(null);
    this.clock = new MatchClock(initialDuration);
  }

  static fromFeed(
    feed: NewFeed,
    params: BoardStateParams,
    initialDuration: number,
  ): BoardState {
    const boardState = new BoardState(params, initialDuration);
    for (const item of feed) {
      boardState.apply(item);
    }
    return boardState;
  }

  // return true if board changed (color was marked/cleared) and false otherwise
  apply(item: NewFeedItem): boolean {
    if (item.type !== "color_mark") {
      this.clock.apply(item);
      return false;
    }
    const didChange = this.isLockout
      ? this.applyLockout(item)
      : this.applyNonLockout(item);
    if (didChange) {
      this.lastMarks[this.getCell(item.squareIndex)] = item;
    }
    return didChange;
  }

  private applyNonLockout(item: FeedColorMark): boolean {
    const colors = this.squares[item.squareIndex];
    if (item.isClear) {
      return colors.delete(item.color);
    }
    if (colors.has(item.color)) {
      return false;
    }
    colors.add(item.color);
    return true;
  }

  private applyLockout(item: FeedColorMark): boolean {
    const cell = this.getCell(item.squareIndex);
    const layer = this.getLayer(item.squareIndex);
    const claims = this.cells[cell];
    if (item.isClear) {
      // only the latest claim can be undone
      if (layer !== claims.length - 1 || claims[layer].color !== item.color) {
        return false;
      }
      claims.pop();
    } else {
      if (this.isLocked(cell) || layer !== claims.length) {
        return false;
      }
      const clockValue = this.clock.valueAt(item.time);
      const revealAt = this.getRevealClockValue(cell);
      if (revealAt != null && clockValue < revealAt) {
        return false;
      }
      claims.push({
        color: item.color,
        goalIndex: item.squareIndex,
        clockValue,
      });
    }
    const lastClaim = claims.at(-1);
    this.squares[cell] =
      lastClaim != null && this.isLocked(cell)
        ? new Set([lastClaim.color])
        : new Set();
    return true;
  }

  getCell(goalIndex: number): number {
    return goalIndex % this.squares.length;
  }

  getLayer(goalIndex: number): number {
    return Math.floor(goalIndex / this.squares.length);
  }

  isLocked(cell: number): boolean {
    const claims = this.cells[cell];
    if (claims.length === 0) {
      return false;
    }
    return (
      claims.length === this.layers ||
      (claims.length >= 2 && claims.at(-1)!.color === claims.at(-2)!.color)
    );
  }

  getRevealClockValue(cell: number): null | number {
    const lastClaim = this.cells[cell].at(-1);
    if (lastClaim == null || this.isLocked(cell)) {
      return null;
    }
    return lastClaim.clockValue + this.layerRevealSeconds;
  }

  // lockout only
  getClaim(goalIndex: number): null | Claim {
    return (
      this.cells[this.getCell(goalIndex)][this.getLayer(goalIndex)] ?? null
    );
  }

  // lockout only
  getCellView(cell: number, time: number): CellView {
    const claims = this.cells[cell];
    const lastClaim = claims.at(-1);
    const isLocked = this.isLocked(cell);
    const revealAt = this.getRevealClockValue(cell);
    const secondsUntilReveal =
      revealAt != null
        ? Math.min(revealAt - this.clock.valueAt(time), this.layerRevealSeconds)
        : null;
    const isWaiting = secondsUntilReveal != null && secondsUntilReveal > 0;
    // until the next layer appears, keep showing the claimed goal
    const goalIndex =
      lastClaim != null && (isLocked || isWaiting)
        ? lastClaim.goalIndex
        : claims.length * this.squares.length + cell;
    return {
      goalIndex,
      color: lastClaim?.color ?? null,
      isDimmed: lastClaim != null && !isLocked,
      isLocked,
      secondsUntilReveal: isWaiting ? secondsUntilReveal : null,
    };
  }

  // time when the last pending reveal will finish
  // used to determine when we can stop re-rendering the board on a short interval
  getLastRevealTime(): null | number {
    let lastRevealTime: null | number = null;
    for (let cell = 0; cell < this.cells.length; cell++) {
      const revealAt = this.getRevealClockValue(cell);
      const revealTime =
        revealAt != null ? this.clock.timeAtValue(revealAt) : null;
      if (
        revealTime != null &&
        (lastRevealTime == null || revealTime > lastRevealTime)
      ) {
        lastRevealTime = revealTime;
      }
    }
    return lastRevealTime;
  }

  hasColor(squareIndex: number, color: BingosyncColor): boolean {
    return this.squares[squareIndex].has(color);
  }

  hasBingo(color: BingosyncColor): boolean {
    return this.lines.some((line) =>
      line.every((i) => this.squares[i].has(color)),
    );
  }

  getScores(): Map<BingosyncColor, number> {
    const scores = new Map<BingosyncColor, number>();
    for (const colors of this.squares) {
      for (const color of colors) {
        scores.set(color, (scores.get(color) ?? 0) + 1);
      }
    }
    return scores;
  }
}
