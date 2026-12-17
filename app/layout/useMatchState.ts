import { useMemo } from "react";
import type { BingosyncColor } from "../color";
import type { FullParsedGame, NewFeed } from "../fetchFeed";
import type { UFOPasta } from "../generator/ufoGenerator";
import type BoardState from "../match/[id]/BoardState";
import type { BoardStateParams } from "../match/[id]/BoardState";
import getFeedWithoutMistakes from "../match/[id]/getFeedWithoutMistakes";
import getMatchResult from "../match/[id]/getMatchResult";
import useBoardState from "../match/[id]/useBoardState";
import useBoardView from "../match/[id]/useBoardView";
import type { BoardView } from "../match/[id]/useBoardView";
import type { GeneralItem } from "../room/[id]/cast/Cast";
import type { GeneralCounts } from "../room/[id]/cast/CastPage";
import { getGameToGoals } from "../room/[id]/cast/findAllGames";
import type { GameToGoals } from "../room/[id]/cast/findAllGames";
import PlayedGameState from "../room/[id]/cast/PlayedGameState";
import useGeneralCounts from "../room/[id]/cast/useGeneralCounts";
import { getPastaIconSets } from "../room/[id]/cast/iconSets";
import getGameList from "../room/[id]/common/getGameList";
import useGeneralGoals from "../room/[id]/common/useGeneralGoals";
import useMembers from "../room/[id]/common/useMembers";
import type {
  GenericMember,
  PlayerMember,
} from "../room/[id]/common/useMembers";
import usePasta from "../room/[id]/common/usePasta";
import useSyncedTimer from "../room/[id]/common/useSyncedTimer";
import type { SyncedTimerState } from "../room/[id]/common/useSyncedTimer";

// TODO: Add audio
const noAudio = () => {};

export type MatchState = {
  game: FullParsedGame;
  feed: NewFeed;
  // includes names for all layers in a layer game
  allSquareNames: ReadonlyArray<string>;
  boardView: BoardView;
  pasta: null | UFOPasta;
  iconSets: ReadonlyArray<string>;
  gameList: { [game: string]: string };
  gameToGoals: GameToGoals;
  players: ReadonlyArray<PlayerMember>;
  allMembers: ReadonlyMap<number, GenericMember>;
  boardStateParams: BoardStateParams;
  boardState: BoardState;
  playedGameState: PlayedGameState;
  generalGoals: ReadonlyArray<GeneralItem>;
  generalCounts: GeneralCounts;
  subcategoryIdToName: ReadonlyMap<number, string>;
  timerState: SyncedTimerState;
  forceReveal: () => void;
  tiebreakWinner: null | BingosyncColor;
};

export default function useMatchState(
  fullParsedGame: FullParsedGame,
  feed: NewFeed,
): MatchState {
  const { game, squares, subcategories } = fullParsedGame;
  const initialDuration = game.initialDuration;
  const { allMembers, players } = useMembers(feed);
  const boardStateParams = useMemo(
    () => ({
      rows: game.rows,
      cols: game.cols,
      isLockout: game.isLockout,
      layers: game.layers,
      layerRevealSeconds: game.layerRevealSeconds,
    }),
    [
      game.rows,
      game.cols,
      game.isLockout,
      game.layers,
      game.layerRevealSeconds,
    ],
  );
  const boardState = useBoardState(feed, boardStateParams, initialDuration);
  const pasta = usePasta(fullParsedGame);
  const iconSets = useMemo(() => getPastaIconSets(pasta), [pasta]);
  const gameList = useMemo(() => getGameList(pasta), [pasta]);
  const allSquareNames = useMemo(() => squares.map((s) => s.name), [squares]);
  const boardView = useBoardView(boardState, allSquareNames);
  const squareNames = boardView.squareNames;
  const gameToGoals = useMemo(
    () =>
      getGameToGoals(
        squareNames,
        Object.keys(gameList).toSorted((a, b) => b.length - a.length),
        pasta,
      ),
    [squareNames, gameList, pasta],
  );
  const generalCounts = useGeneralCounts(feed, squares, subcategories);
  const generalGoals = useGeneralGoals(pasta, squareNames);
  const playedGameState = useMemo(() => PlayedGameState.fromFeed(feed), [feed]);
  const subcategoryIdToName = useMemo(
    () => new Map(subcategories.map((sc) => [sc.subcategoryId, sc.name])),
    [subcategories],
  );
  const { timerState, forceReveal } = useSyncedTimer({
    gameId: game.id,
    feed,
    playAudio: noAudio,
    isCast: false,
    members: allMembers,
    initialDuration,
  });
  const tiebreakWinner = useMemo(() => {
    const matchResult = getMatchResult(
      getFeedWithoutMistakes(feed, boardStateParams, initialDuration),
      boardStateParams,
      initialDuration,
    );
    return matchResult.length > 0 && matchResult[0].winType === "Tiebreak"
      ? matchResult[0].color
      : null;
  }, [feed, boardStateParams, initialDuration]);

  return useMemo(
    () => ({
      game: fullParsedGame,
      feed,
      allSquareNames,
      boardView,
      pasta,
      iconSets,
      gameList,
      gameToGoals,
      players,
      allMembers,
      boardStateParams,
      boardState,
      playedGameState,
      generalGoals,
      generalCounts,
      subcategoryIdToName,
      timerState,
      forceReveal,
      tiebreakWinner,
    }),
    [
      fullParsedGame,
      feed,
      allSquareNames,
      boardView,
      pasta,
      iconSets,
      gameList,
      gameToGoals,
      players,
      allMembers,
      boardStateParams,
      boardState,
      playedGameState,
      generalGoals,
      generalCounts,
      subcategoryIdToName,
      timerState,
      forceReveal,
      tiebreakWinner,
    ],
  );
}
