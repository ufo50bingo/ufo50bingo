import type { CSSProperties } from "react";
import Board from "../Board";
import { getColorGradient, getColorHex } from "../color";
import type { BingosyncColor } from "../color";
import { getFontFamily } from "../font/getFontClassname";
import playedGameClasses from "../room/[id]/cast/PlayedGame.module.css";
import GeneralIcon from "../room/[id]/cast/GeneralIcon";
import { pickIconSet } from "../room/[id]/cast/iconSets";
import PlayedGame from "../room/[id]/cast/PlayedGame";
import PlayedGameDuration from "../room/[id]/cast/PlayedGameDuration";
import type { TPlayedGame } from "../room/[id]/cast/PlayedGameState";
import NotStartedBoardCover from "../room/[id]/common/NotStartedBoardCover";
import SyncedTimer from "../room/[id]/common/SyncedTimer";
import SyncedTimerBoardCover from "../room/[id]/common/SyncedTimerBoardCover";
import type { PlayerMember } from "../room/[id]/common/useMembers";
import type { DisplaySettings } from "../stream/draftStreamLayout";
import StandaloneFeed from "./StandaloneFeed";
import StandaloneGeneralCount from "./StandaloneGeneralCount";
import StandaloneText, { getFlexAlign } from "./StandaloneText";
import type { MatchState } from "./useMatchState";
import type { HasColor, Widget } from "./widgetTypes";

type Props = {
  widget: Widget;
  match: MatchState;
  display: DisplaySettings;
};

const TIEBREAKER_STYLE = {
  display: "inline-block",
  lineHeight: 0.9,
  // 3px at the cast view's 44px score
  borderBottom: "0.07em solid currentColor",
} as const;

// where the widget goes on the canvas
export function getWidgetPositionStyle(widget: Widget): CSSProperties {
  return {
    position: "absolute",
    left: widget.x,
    top: widget.y,
    width: widget.width,
    height: widget.height,
    zIndex: widget.z,
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  };
}

function getPlayer(match: MatchState, playerNum: number): null | PlayerMember {
  return match.players[playerNum - 1] ?? null;
}

function getPlayerColor(match: MatchState, playerNum: number): BingosyncColor {
  return getPlayer(match, playerNum)?.color ?? "red";
}

function getWidgetColor(color: HasColor["color"], match: MatchState): string {
  switch (color.type) {
    case "custom_color":
      return color.color;
    case "player_color":
      return getColorHex(getPlayerColor(match, color.playerNum));
  }
}

function getRecentGame(
  match: MatchState,
  playerNum: number,
  recentGameNumber: number,
): null | TPlayedGame {
  const player = getPlayer(match, playerNum);
  if (player == null) {
    return null;
  }
  const games = match.playedGameState.getPlayedGames(player.userId);
  return games[games.length - recentGameNumber] ?? null;
}

function getCurrentGameHighlights(
  match: MatchState,
): ReadonlyArray<ReadonlyArray<BingosyncColor>> {
  if (match.feed.some((item) => item.type === "end_game")) {
    return [];
  }
  const highlights: Array<Array<BingosyncColor>> =
    match.boardView.squareNames.map(() => []);
  for (const {
    userId,
    subcategoryId,
  } of match.playedGameState.getAllActiveIds()) {
    const subcategoryName = match.subcategoryIdToName.get(subcategoryId);
    const color = match.allMembers.get(userId)?.color;
    if (subcategoryName == null || color == null) {
      continue;
    }
    for (const [, index] of match.gameToGoals[subcategoryName] ?? []) {
      if (!highlights[index].includes(color)) {
        highlights[index].push(color);
      }
    }
  }
  return highlights;
}

export default function WidgetContent({ widget, match, display }: Props) {
  const { game } = match.game;
  const isNotStarted = match.timerState.type === "not_started";
  switch (widget.type) {
    case "board":
      return (
        <Board
          pasta={match.pasta}
          squareNames={match.boardView.squareNames}
          squareColors={match.boardView.squareColors}
          squareStates={match.boardView.squareStates}
          squareLastMarks={match.boardView.squareLastMarks}
          highlights={getCurrentGameHighlights(match)}
          onClickSquare={null}
          boardCover={
            isNotStarted ? (
              <NotStartedBoardCover />
            ) : (
              <SyncedTimerBoardCover
                isCast={true}
                timerState={match.timerState}
                isBoardVisibleByDefault={true}
                forceReveal={match.forceReveal}
              />
            )
          }
          shownDifficulties={display.shownDifficulties}
          shouldShorten={display.shortenGoals}
          shouldSplitGameName={display.shouldSplitGameName}
          viewerColor={null}
          castInfo={{
            leftColor: getPlayerColor(match, 1),
            rightColor: getPlayerColor(match, 2),
          }}
          maxFontSize={widget.defaultSize}
          minFontSize={widget.canShrink ? widget.minSize : widget.defaultSize}
          rows={game.rows}
          columns={game.cols}
          squarePadding={widget.squarePadding}
          borderWidth={widget.borderWidth}
          borderColor={widget.borderColor}
          blankSquareColor={widget.blankSquareColor}
          difficultyTagSize={widget.difficultyTagSize}
          fontFamily={getFontFamily(widget.font) ?? undefined}
          textColor={getWidgetColor(widget.color, match)}
        />
      );
    case "recent_game": {
      const recentGame = getRecentGame(
        match,
        widget.playerNum,
        widget.recentGameNumber,
      );
      if (recentGame == null) {
        return (
          <div className={playedGameClasses.container}>
            <img
              alt="No game"
              src={`/cobwebs/cobwebs${(widget.recentGameNumber - 1) % 6}.png`}
              className={playedGameClasses.gameIcon}
            />
          </div>
        );
      }
      return (
        <PlayedGame
          recentGame={recentGame}
          subcategoryIdToName={match.subcategoryIdToName}
          font={widget.font}
          gameList={match.gameList}
          showTimer={widget.hasDefaultTimer}
        />
      );
    }
    case "recent_game_timer": {
      const recentGame = getRecentGame(
        match,
        widget.playerNum,
        widget.recentGameNumber,
      );
      if (recentGame == null) {
        return null;
      }
      return (
        <StandaloneText
          widget={widget}
          color={getWidgetColor(widget.color, match)}
          text={<PlayedGameDuration recentGame={recentGame} />}
        />
      );
    }
    case "general_icon":
    case "general_count": {
      const general = match.generalGoals[widget.generalNumber - 1];
      if (general == null) {
        return null;
      }
      const player = getPlayer(match, widget.playerNum);
      const countState =
        player != null
          ? match.generalCounts[general.foundGoal.resolvedGoal]?.[player.userId]
          : null;
      const count = Object.values(countState ?? {}).reduce(
        (sum, n) => sum + n,
        0,
      );
      const markedColors = match.boardState.squares[general.squareIndex];
      const isComplete = markedColors.has(
        getPlayerColor(match, widget.playerNum),
      );
      if (widget.type === "general_count") {
        return (
          <StandaloneGeneralCount
            widget={widget}
            color={getWidgetColor(widget.color, match)}
            count={count}
            isComplete={isComplete}
          />
        );
      }
      // in a non-lockout match, another team completing the general doesn't
      // gray it out
      const isOpponentClaimed =
        game.isLockout && !isComplete && markedColors.size > 0;
      return (
        <GeneralIcon
          foundGoal={general.foundGoal}
          iconType={pickIconSet(display.iconSet, match.iconSets)}
          isHidden={isNotStarted}
          isGray={isComplete || isOpponentClaimed}
          countInfo={
            widget.hasInsetCount
              ? { hasCheck: isComplete, count, font: widget.font }
              : undefined
          }
        />
      );
    }
    case "match_timer":
      return (
        <StandaloneText
          widget={widget}
          color={getWidgetColor(widget.color, match)}
          text={
            <SyncedTimer
              timerState={match.timerState}
              showStart={widget.showStart}
            />
          }
        />
      );
    case "player_score": {
      const color = getPlayerColor(match, widget.playerNum);
      const score =
        getPlayer(match, widget.playerNum) != null
          ? (match.boardState.getScores().get(color) ?? 0)
          : 0;
      return (
        <StandaloneText
          widget={widget}
          color={getWidgetColor(widget.color, match)}
          text={
            widget.showTiebreaker && match.tiebreakWinner === color ? (
              <span style={TIEBREAKER_STYLE}>{score}</span>
            ) : (
              score
            )
          }
          style={
            widget.hasDefaultBackground
              ? { borderRadius: 8, backgroundImage: getColorGradient(color) }
              : undefined
          }
        />
      );
    }
    case "player_pronouns":
      return (
        <StandaloneText
          widget={widget}
          color={getWidgetColor(widget.color, match)}
          text={getPlayer(match, widget.playerNum)?.pronouns ?? ""}
        />
      );
    case "player_name":
      return (
        <StandaloneText
          widget={widget}
          color={getWidgetColor(widget.color, match)}
          text={getPlayer(match, widget.playerNum)?.name ?? ""}
        />
      );
    case "plain_text":
      return (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: getFlexAlign(widget.verticalAlign),
            textAlign: widget.horizontalAlign,
            boxSizing: "border-box",
            border: `${widget.borderWidth}px solid ${widget.borderColor}`,
            paddingLeft: widget.paddingLeft,
            paddingRight: widget.paddingRight,
            paddingTop: widget.paddingTop,
            paddingBottom: widget.paddingBottom,
            color: getWidgetColor(widget.color, match),
            fontFamily: getFontFamily(widget.font) ?? undefined,
            fontSize: widget.defaultSize,
            whiteSpace: "pre-wrap",
          }}
        >
          {widget.text}
        </div>
      );
    case "feed":
      return (
        <StandaloneFeed
          widget={widget}
          feed={match.feed}
          boardStateParams={match.boardStateParams}
          squareNames={match.allSquareNames}
          members={match.allMembers}
          initialDuration={match.game.game.initialDuration}
        />
      );
    default:
      widget satisfies never;
      return null;
  }
}
