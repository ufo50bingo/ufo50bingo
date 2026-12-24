import SquareText from "./SquareText";
import classes from "./Board.module.css";
import {
  CSSProperties,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Difficulty } from "./goals";
import findGoal, { FoundGoal } from "./findGoal";
import { STANDARD_UFO } from "./pastas/standardUfo";
import { SPICY_UFO } from "./pastas/spicyUfo";
import { useRightClickBehaviorContext } from "./settings/RightClickBehaviorContext";
import { useShouldShortenContext } from "./settings/ShouldShortenContext";
import { useShouldSplitGameNameContext } from "./settings/ShouldSplitGameNameContext";
import { NES_50_UFO } from "./pastas/nes50Ufo";
import { EVERY_GAME_UFO } from "./pastas/everyGameUfo";
import HeldHandIcon from "./HeldHandIcon";
import { IconLock } from "@tabler/icons-react";
import { UFOPasta } from "./generator/ufoGenerator";
import type { FeedColorMark } from "./fetchFeed";
import {
  BingosyncColor,
  BLANK_SQUARE_CLASS,
  COLOR_INFO,
  getColorGradient,
  getColorHex,
} from "./color";

export type SquareState = {
  layer: number;
  layerCount: number;
  isDimmed: boolean;
  isLocked: boolean;
  countdown: null | number;
};

type Props = {
  squareNames: ReadonlyArray<string>;
  squareColors: ReadonlyArray<ReadonlyArray<BingosyncColor>>;
  squareStates?: ReadonlyArray<SquareState>;
  squareLastMarks?: ReadonlyArray<null | FeedColorMark>;
  overlays?: ReadonlyArray<null | ReactNode>;
  highlights?: ReadonlyArray<null | ReadonlyArray<BingosyncColor>>;
  onClickSquare: null | undefined | ((squareIndex: number) => void);
  onRightClickSquare?: (squareIndex: number) => void;
  shownDifficulties: ReadonlyArray<Difficulty>;
  viewerColor: BingosyncColor | null;
  viewerUserId?: null | number;
  boardCover: ReactNode;
  castInfo?: { leftColor: BingosyncColor; rightColor: BingosyncColor };
  pasta?: null | UFOPasta;
  rows?: number;
  columns?: number;
  maxFontSize?: number;
  minFontSize?: number;
  canShowRecent?: boolean;
  shouldShorten?: boolean;
  shouldSplitGameName?: boolean;
  squarePadding?: number;
  borderWidth?: number;
  borderColor?: string;
  blankSquareColor?: string;
  fontFamily?: string;
  textColor?: string;
  difficultyTagSize?: null | number;
};

// px height of the completion time overlays
const OVERLAY_HEIGHT = 20;
// px height of the layer dots
const LAYER_DOTS_HEIGHT = 8;
const DEFAULT_BORDER_COLOR = "#424242";

function getDifficulty(
  foundGoal: FoundGoal<string, string, string>,
  shownDifficulties: ReadonlyArray<Difficulty>,
): null | ReactNode {
  const difficulty = foundGoal.isGeneral ? "general" : foundGoal.category;
  if (!shownDifficulties.includes(difficulty as Difficulty)) {
    return null;
  }
  let difficultyClass;
  let letter;
  switch (difficulty) {
    case "easy":
      difficultyClass = classes.easy;
      letter = "E";
      break;
    case "medium":
      difficultyClass = classes.medium;
      letter = "M";
      break;
    case "hard":
      difficultyClass = classes.hard;
      letter = "H";
      break;
    case "veryhard":
      difficultyClass = classes.veryhard;
      letter = "V";
      break;
    case "general":
      difficultyClass = classes.general;
      letter = "G";
      break;
    default:
      return null;
  }
  return (
    <>
      <div className={`${classes.difficulty} ${difficultyClass}`} />
      <div className={classes.difficultyBorder} />
      <div className={classes.difficultyLetter}>{letter}</div>
    </>
  );
}

function getColorHexOrCustom(color: string): string {
  const info = COLOR_INFO.find((c) => c.key === color);
  if (info != null) {
    return info.hex;
  }
  return color;
}

function getBorderStyles(
  colors: null | undefined | ReadonlyArray<string>,
): undefined | CSSProperties {
  if (colors == null || colors.length < 1) {
    return undefined;
  }
  const topAndLeft = getColorHexOrCustom(colors[0]);
  const bottomAndRight =
    colors.length > 1
      ? getColorHexOrCustom(colors[1])
      : getColorHexOrCustom(colors[0]);

  const boxShadow = `inset 15px 0 10px -10px ${topAndLeft}, inset 0 15px 10px -10px ${topAndLeft}, inset -15px 0 10px -10px ${bottomAndRight}, inset 0 -15px 10px -10px ${bottomAndRight}`;

  return {
    boxShadow,
    borderTopColor: topAndLeft,
    borderLeftColor: topAndLeft,
    borderRightColor: bottomAndRight,
    borderBottomColor: bottomAndRight,
  };
}

// adds diagonal stripes, and tries to give equal area
function getStripeStyles(colors: ReadonlyArray<BingosyncColor>): CSSProperties {
  const stops: Array<string> = [];
  let prevPercent = 0;
  colors.forEach((color, index) => {
    const areaFraction = (index + 1) / colors.length;
    const position =
      areaFraction <= 0.5
        ? Math.sqrt(areaFraction / 2)
        : 1 - Math.sqrt((1 - areaFraction) / 2);
    const percent = position * 100;
    const hex = getColorHex(color);
    stops.push(`${hex} ${prevPercent}%`, `${hex} ${percent}%`);
    prevPercent = percent;
  });
  return {
    backgroundImage: `linear-gradient(to bottom right, ${stops.join(", ")})`,
  };
}

export default function Board({
  squareNames,
  squareColors,
  squareStates,
  squareLastMarks,
  overlays,
  highlights,
  onClickSquare,
  onRightClickSquare,
  shownDifficulties,
  viewerColor,
  viewerUserId,
  boardCover,
  castInfo,
  pasta,
  rows = 5,
  columns = 5,
  maxFontSize = 14,
  minFontSize = 9.1,
  canShowRecent = true,
  shouldShorten: shouldShortenOverride,
  shouldSplitGameName: shouldSplitGameNameOverride,
  squarePadding = 5,
  borderWidth = 1,
  borderColor = DEFAULT_BORDER_COLOR,
  blankSquareColor,
  fontFamily,
  textColor,
  difficultyTagSize,
}: Props) {
  const { rightClickBehavior } = useRightClickBehaviorContext();
  const { shouldShortenPlay, shouldShortenCast } = useShouldShortenContext();
  const { shouldSplitGameNamePlay, shouldSplitGameNameCast } =
    useShouldSplitGameNameContext();
  const [rightClickCounts, setRightClickCounts] = useState<
    ReadonlyArray<number | null>
  >(squareNames.map((_) => null));

  const prevSquareLastMarks = useRef(squareLastMarks);
  // seconds until the next layer is revealed, or 0
  const [recentCountdowns, setRecentCountdowns] = useState<
    ReadonlyArray<null | number>
  >(() => squareNames.map((_) => null));
  useEffect(() => {
    const newlyMarked = (squareLastMarks ?? []).map(
      (lastMark, squareIndex) =>
        lastMark != null &&
        !isSameMark(lastMark, prevSquareLastMarks.current?.[squareIndex]) &&
        (squareStates?.[squareIndex]?.countdown != null ||
          lastMark.userId !== viewerUserId),
    );
    if (canShowRecent && newlyMarked.some(Boolean)) {
      setRecentCountdowns((prev) =>
        prev.map((val, squareIndex) =>
          newlyMarked[squareIndex]
            ? (squareStates?.[squareIndex]?.countdown ?? 0)
            : val,
        ),
      );
    }
    prevSquareLastMarks.current = squareLastMarks;
  }, [squareLastMarks, squareStates, viewerUserId, canShowRecent]);

  const shouldShorten =
    shouldShortenOverride ??
    (castInfo != null ? shouldShortenCast : shouldShortenPlay);
  const shouldSplitGameName =
    shouldSplitGameNameOverride ??
    (castInfo != null ? shouldSplitGameNameCast : shouldSplitGameNamePlay);

  const rightClickHighlights = useMemo(() => {
    if (
      highlights != null ||
      viewerColor == null ||
      rightClickBehavior.length < 1
    ) {
      return null;
    }
    const newHighlights: null | Array<null | ReadonlyArray<string>> = Array(
      rows * columns,
    ).fill(null);
    rightClickCounts.forEach((behaviorIndex, squareIndex) => {
      if (behaviorIndex == null) {
        return;
      }
      const behavior =
        rightClickBehavior[
          Math.min(rightClickBehavior.length - 1, behaviorIndex)
        ];
      if (behavior.type === "custom_color") {
        newHighlights[squareIndex] = [behavior.color];
      } else if (behavior.type === "my_color") {
        newHighlights[squareIndex] = [viewerColor];
      }
    });
    return newHighlights;
  }, [
    columns,
    highlights,
    rightClickBehavior,
    rightClickCounts,
    rows,
    viewerColor,
  ]);
  const resolvedHighlights = highlights ?? rightClickHighlights;
  return (
    <div
      className={classes.boardContainer}
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
      }}
    >
      {squareNames.map((name, squareIndex) => {
        const foundGoal =
          pasta != null
            ? findGoal(name, pasta)
            : (findGoal(name, STANDARD_UFO) ??
              findGoal(name, SPICY_UFO) ??
              findGoal(name, NES_50_UFO) ??
              findGoal(name, EVERY_GAME_UFO));
        const maybeShortGoal = shouldShorten
          ? (foundGoal?.short?.resolved ?? name)
          : name;
        const split = shouldSplitGameName
          ? splitGameName(maybeShortGoal)
          : null;
        const displayGoal =
          split != null ? (
            <>
              <div
                style={{
                  opacity: "70%",
                  fontSize: "85%",
                  marginBottom: "0.5em",
                }}
              >
                {split[0]}
              </div>
              <div>{split[1]}</div>
            </>
          ) : (
            maybeShortGoal
          );
        const colors = squareColors[squareIndex] ?? [];
        const squareState = squareStates?.[squareIndex];
        const rightClickCount = rightClickCounts[squareIndex];
        const isStarred =
          rightClickCount == null
            ? false
            : rightClickBehavior[
                Math.min(rightClickBehavior.length - 1, rightClickCount)
              ].type === "star";
        let heldColor: BingosyncColor | null = null;
        if (
          castInfo != null &&
          rightClickCount != null &&
          colors.length === 0
        ) {
          const curBehavior =
            rightClickBehavior[
              Math.min(rightClickBehavior.length - 1, rightClickCount)
            ].type;
          if (curBehavior === "left_hold") {
            heldColor = castInfo.leftColor;
          } else if (curBehavior === "right_hold") {
            heldColor = castInfo.rightColor;
          }
        }
        const recentCountdown = canShowRecent
          ? recentCountdowns[squareIndex]
          : null;
        const recentClass = recentCountdown != null ? classes.recent : "";
        const isDimmed = squareState?.isDimmed === true;
        const isBlank = colors.length === 0 || isDimmed;
        const colorClass = isBlank ? BLANK_SQUARE_CLASS : "";
        const { boxShadow: highlightGlow, ...highlightBorders } =
          isBlank && squareState?.countdown == null
            ? (getBorderStyles(resolvedHighlights?.[squareIndex]) ?? {})
            : {};
        const style =
          colors.length > 1
            ? getStripeStyles(colors)
            : !isBlank
              ? {
                  ...highlightBorders,
                  backgroundImage: getColorGradient(colors[0]),
                }
              : highlightBorders;
        return (
          <div
            key={squareIndex}
            className={`${classes.unselectable} ${classes.square} ${recentClass} ${colorClass}`}
            onClick={() => onClickSquare != null && onClickSquare(squareIndex)}
            onAnimationEnd={() =>
              setRecentCountdowns((prev) => prev.with(squareIndex, null))
            }
            onContextMenu={(event) => {
              event.preventDefault();
              if (onRightClickSquare != null) {
                onRightClickSquare(squareIndex);
                return;
              }
              const oldCount = rightClickCounts[squareIndex];
              const newRightClickCounts = [...rightClickCounts];
              const maxCount = rightClickBehavior.length - 1;
              newRightClickCounts[squareIndex] =
                oldCount == null
                  ? 0
                  : oldCount >= maxCount
                    ? null
                    : oldCount + 1;
              setRightClickCounts(newRightClickCounts);
            }}
            style={{
              // before style, so highlight border colors still win
              borderTopColor: borderColor,
              borderRightColor: borderColor,
              borderBottomColor: borderColor,
              borderLeftColor: borderColor,
              ...style,
              backgroundColor: isBlank ? blankSquareColor : undefined,
              padding:
                squareState != null
                  ? `${squarePadding}px ${squarePadding}px ${squarePadding + LAYER_DOTS_HEIGHT}px`
                  : squarePadding,
              borderWidth,
              fontFamily,
              color: textColor,
              ...(recentCountdown
                ? { "--recent-countdown": `${recentCountdown}s` }
                : {}),
              ...(difficultyTagSize != null
                ? { "--difficulty-size": `${difficultyTagSize}px` }
                : {}),
            }}
          >
            {isDimmed && (
              <div
                className={classes.dimmed}
                style={{ backgroundImage: getColorGradient(colors[0]) }}
              />
            )}
            {highlightGlow != null && (
              <div
                className={classes.highlightGlow}
                style={{ boxShadow: highlightGlow }}
              />
            )}
            {isStarred && <div className={classes.starred} />}
            {heldColor != null && (
              <>
                <div
                  className={classes.held}
                  style={{ backgroundImage: getColorGradient(heldColor) }}
                />
                <HeldHandIcon color={heldColor} className={classes.hand} />
              </>
            )}
            {shownDifficulties.length > 0 &&
              foundGoal != null &&
              getDifficulty(foundGoal, shownDifficulties)}
            <SquareText
              key={`${shouldSplitGameName}-${maybeShortGoal}`}
              text={displayGoal}
              horizontalPadding={2 * squarePadding}
              verticalPadding={
                2 * squarePadding +
                (overlays != null ? OVERLAY_HEIGHT : 0) +
                (squareState != null ? LAYER_DOTS_HEIGHT : 0)
              }
              maxFontSize={maxFontSize}
              minFontSize={minFontSize}
            />
            {overlays != null && overlays[squareIndex] != null && (
              <div className={classes.overlay}>{overlays[squareIndex]}</div>
            )}
            {squareState != null && (
              <div className={classes.layerDots}>
                {squareState.isLocked ? (
                  <div className={classes.locked}>
                    <IconLock size={7} stroke={3} />
                    LOCKED
                  </div>
                ) : squareState.layer === squareState.layerCount - 1 ? (
                  <div className={classes.finalLayer}>FINAL</div>
                ) : (
                  Array.from({ length: squareState.layerCount }, (_, layer) => (
                    <div
                      key={layer}
                      className={`${classes.layerDot} ${
                        layer === squareState.layer
                          ? classes.currentLayerDot
                          : ""
                      }`}
                    />
                  ))
                )}
              </div>
            )}
            {squareState?.countdown != null && (
              <div className={classes.countdown}>{squareState.countdown}</div>
            )}
          </div>
        );
      })}
      {boardCover}
    </div>
  );
}

function splitGameName(goal: string): null | [string, string] {
  for (
    let colonIndex = goal.lastIndexOf(":");
    colonIndex > 0;
    colonIndex = goal.lastIndexOf(":", colonIndex - 1)
  ) {
    const gameName = goal.slice(0, colonIndex);
    if (gameName.toUpperCase() === gameName) {
      return [gameName, goal.slice(colonIndex + 1)];
    }
  }
  return null;
}

// the feed can be reloaded with new objects
function isSameMark(
  a: FeedColorMark,
  b: undefined | null | FeedColorMark,
): boolean {
  return (
    b != null &&
    a.userId === b.userId &&
    a.time === b.time &&
    a.squareIndex === b.squareIndex &&
    a.isClear === b.isClear
  );
}
