"use client";

import { Button, Group, Stack, Text, Tooltip } from "@mantine/core";
import { useMemo, useState } from "react";
import Feed from "../common/Feed";
import { Game, ORDERED_GAMES, ProperGame } from "@/app/goals";
import { getAllTerminalCodes, getGameToGoals } from "./findAllGames";
import GeneralGoal from "./GeneralGoal";
import InfoCard from "./InfoCard";
import GameInfo from "./GameInfo";
import CastSettings from "./CastSettings";
import type { LayoutSummary } from "@/app/layout/fetchUserLayouts";
import EditSquare from "./EditSquare";
import { CountChange } from "./useSyncedState";
import useLocalState from "./useLocalState";
import useFeedSocket from "../common/useFeedSocket";
import useSounds from "../play/useSounds";
import GameSelector from "./GameSelector";
import { FoundGoalWithCast } from "@/app/findGoal";
import useCountPosition from "./useCountPosition";
import useFont from "@/app/font/useFont";
import { getColorHex } from "@/app/color";
import useSyncedTimer from "../common/useSyncedTimer";
import SyncedTimerBoardCover from "../common/SyncedTimerBoardCover";
import NotStartedBoardCover from "../common/NotStartedBoardCover";
import SyncedTimer from "../common/SyncedTimer";
import StartPauseButton from "../common/StartPauseButton";
import {
  PlayerTrackerRestrictions,
  UFOPasta,
} from "@/app/generator/ufoGenerator";
import getGameList, { UFO_50_GAME_LIST } from "../common/getGameList";
import { GeneralSettings } from "../play/GeneralSection";
import useCastRightClickBehavior from "./useCastRightClickBehavior";
import { RightClickBehaviorContext } from "@/app/settings/RightClickBehaviorContext";
import {
  FeedCurrentSubcategory,
  FeedGoalProgress,
  FullParsedGame,
} from "@/app/fetchFeed";
import useBoardState from "@/app/match/[id]/useBoardState";
import useMembers from "../common/useMembers";
import { useServerOffsetContext } from "../ServerOffsetContext";
import CastBoardWithTrackers from "./CastBoardWithTrackers";
import useBoardView from "@/app/match/[id]/useBoardView";
import usePasta from "../common/usePasta";
import useGeneralGoals from "../common/useGeneralGoals";
import useGeneralCounts from "./useGeneralCounts";
import PlayedGameState from "./PlayedGameState";
import getFeedWithoutMistakes from "@/app/match/[id]/getFeedWithoutMistakes";
import getMatchResult from "@/app/match/[id]/getMatchResult";
import EndMatchPopover from "../common/EndMatchPopover";
import { IconFlagCheck } from "@tabler/icons-react";
import useIsEnded from "../common/useIsEnded";
import { getPastaIconSets, pickIconSet } from "./iconSets";
import { useRelativeTimeContext } from "@/app/settings/RelativeTimeContext";

export const CASTER_RESTRICTIONS: PlayerTrackerRestrictions = {
  allowed_difficulty_tags: null,
  allow_fast_sort: true,
  show_on_card_tooltips: true,
  show_multi_goal_games: true,
};

export type FoundStandardGeneral = FoundGoalWithCast<string, string, string>;
export type GeneralItem = {
  foundGoal: FoundStandardGeneral;
  pasta: UFOPasta;
  squareIndex: number;
};

export type CastProps = {
  game: FullParsedGame;
  userId: null | number;
  token: null | string;
  isWatch: boolean;
  layouts: null | ReadonlyArray<LayoutSummary>;
};

export default function Cast({
  game: fullParsedGame,
  userId,
  token,
  isWatch,
  layouts,
}: CastProps) {
  const { game, feed: initialFeed, squares, subcategories } = fullParsedGame;
  const gameId = game.id;
  const isLockout = game.isLockout;
  const { getServerMsFromClientMs } = useServerOffsetContext();
  // includes names for all layers in a layer game
  const allSquareNames = useMemo(() => squares.map((s) => s.name), [squares]);
  const [soundChoices, setSoundChoices, playAudio] = useSounds("cast");
  const { isRelativeTimeCast } = useRelativeTimeContext();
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
  const initialDuration = game.initialDuration;
  const { feed, reconnectModal, sendEvents } = useFeedSocket({
    gameId,
    initialFeed,
    boardStateParams,
    userId,
    playAudio,
    token,
    initialDuration: initialDuration,
    isPlay: false,
  });
  const { allMembers, players, casters } = useMembers(feed);
  const boardState = useBoardState(feed, boardStateParams, initialDuration);
  const boardView = useBoardView(boardState, allSquareNames);
  const squareNames = boardView.squareNames;
  const [rightClickBehavior, setRightClickBehavior] =
    useCastRightClickBehavior();
  const rightClickBehaviorContextValue = useMemo(
    () => ({
      rightClickBehavior,
      setRightClickBehavior,
      customColor: getColorHex("red"),
      setCustomColor: () => {},
    }),
    [rightClickBehavior, setRightClickBehavior],
  );

  const pasta = usePasta(fullParsedGame);

  const gameList = useMemo(() => getGameList(pasta), [pasta]);
  const isUfo50GameList = gameList === UFO_50_GAME_LIST;
  const sortedGameList = useMemo(
    () => Object.keys(gameList).toSorted((a, b) => b.length - a.length),
    [gameList],
  );
  const gameToGoals = useMemo(
    () => getGameToGoals(squareNames, sortedGameList, pasta),
    [squareNames, sortedGameList, pasta],
  );
  const terminalCodes = useMemo(
    () => getAllTerminalCodes(squareNames),
    [squareNames],
  );
  const [editingIndex, setEditingIndex] = useState<null | number>(null);
  const [isDetecting, setIsDetecting] = useState(true);

  const generals = useGeneralCounts(feed, squares, subcategories);

  const subcategoryIdToName = useMemo(
    () => new Map(subcategories.map((sc) => [sc.subcategoryId, sc.name])),
    [subcategories],
  );
  const playedGameState = useMemo(() => PlayedGameState.fromFeed(feed), [feed]);
  const {
    shownDifficulties,
    showAll,
    setShownDifficulties,
    addShowAll,
    sortType,
    setSortType,
    iconType,
    setIconType,
    hideByDefault,
    setHideByDefault,
    showGameSelector,
    setShowGameSelector,
    showRecentGames,
    setShowRecentGames,
  } = useLocalState(gameId);

  const { timerState, forceReveal } = useSyncedTimer({
    gameId,
    feed,
    playAudio,
    isCast: false,
    members: allMembers,
    initialDuration,
  });

  const [font, setFont] = useFont();

  const [countPosition, setCountPosition] = useCountPosition();

  const generalGoals = useGeneralGoals(pasta, squareNames);
  const iconSets = useMemo(() => getPastaIconSets(pasta), [pasta]);
  const iconSet = pickIconSet(iconType, iconSets);
  const generalSettings: GeneralSettings = useMemo(
    () => ({
      sort: sortType,
      shouldSegment: true,
      type: "full",
    }),
    [sortType],
  );

  const multiGoalGames = Object.keys(gameToGoals).filter(
    (game) => gameToGoals[game].length > 1,
  );
  const canChronoLogicalSort = multiGoalGames.every((game) =>
    ORDERED_GAMES.includes(game as ProperGame),
  );
  if (canChronoLogicalSort && sortType === "chronological") {
    multiGoalGames.sort(
      (a, b) =>
        ORDERED_GAMES.indexOf(a as Game) - ORDERED_GAMES.indexOf(b as Game),
    );
  } else {
    multiGoalGames.sort((a, b) => a.localeCompare(b));
  }
  const multiGoalGameElements = multiGoalGames.map((game) => (
    <GameInfo
      key={game}
      game={game as Game}
      goals={gameToGoals[game]}
      description={null}
      canShowTooltip={true}
      boardStateParams={boardStateParams}
    />
  ));

  const setGeneralGameCount =
    sendEvents == null
      ? null
      : async (change: CountChange) => {
          const foundSquare = squares.find(
            (square) => square.name === change.goal,
          );
          const foundSubcategory = subcategories.find(
            (sc) => sc.name === change.game,
          );
          const event: FeedGoalProgress = {
            type: "goal_progress",
            userId: change.userId,
            time: getServerMsFromClientMs(Date.now()) / 1000,
            goalId: foundSquare!.goalId,
            subcategoryId: foundSubcategory!.subcategoryId,
            count: change.count,
          };
          await sendEvents([event]);
        };

  const teamColors = useMemo(
    () => [...new Set(players.map((p) => p.color))],
    [players],
  );
  // in lockout, a general is completed if any team completed it
  // in non-lockout, it's only completed if every team has finished it
  const isGeneralFinished = (g: GeneralItem) => {
    const colors = boardState.squares[g.squareIndex];
    return isLockout
      ? colors.size > 0
      : teamColors.length > 0 && teamColors.every((c) => colors.has(c));
  };

  const getCard = (g: GeneralItem, h: null | undefined | number) => (
    <GeneralGoal
      key={g.foundGoal.resolvedGoal}
      isPlay={false}
      gameToGoals={gameToGoals}
      foundGoal={g.foundGoal}
      setGeneralGameCount={setGeneralGameCount}
      isFinished={isGeneralFinished(g)}
      terminalCodes={terminalCodes}
      countState={generals[g.foundGoal.resolvedGoal]}
      showAll={showAll.includes(g.foundGoal.resolvedGoal)}
      addShowAll={addShowAll}
      generalTrackerPlayers={players.slice(0, 2)}
      style={{ height: `${h ?? 300}px` }}
      settings={generalSettings}
      pasta={g.pasta}
      restrictions={CASTER_RESTRICTIONS}
      boardStateParams={boardStateParams}
    />
  );

  const numRows = Math.ceil(players.length / 2);
  const gameSelectorHeight = numRows * 44;

  const canAddSubcategory = timerState.type !== "not_started";
  const isHiddenForWatch = isWatch && timerState.type === "not_started";

  const addSubcategoryName =
    sendEvents == null
      ? null
      : async (userId: number, newGame: string | null) => {
          if (!canAddSubcategory) {
            return;
          }
          const subcategoryId =
            subcategories.find((sc) => sc.name === newGame)?.subcategoryId ??
            null;
          const event: FeedCurrentSubcategory = {
            type: "current_subcategory",
            userId,
            // eslint-disable-next-line react-hooks/purity
            time: getServerMsFromClientMs(Date.now()) / 1000,
            subcategoryId,
          };
          sendEvents([event]);
        };

  const feedWithoutMistakes = useMemo(
    () => getFeedWithoutMistakes(feed, boardStateParams, initialDuration),
    [boardStateParams, feed, initialDuration],
  );
  const matchResult = useMemo(
    () =>
      getMatchResult(feedWithoutMistakes, boardStateParams, initialDuration),
    [boardStateParams, feedWithoutMistakes, initialDuration],
  );

  const boardHeight = 95 * game.rows;

  const isEnded = useIsEnded(feed);

  return (
    <RightClickBehaviorContext.Provider value={rightClickBehaviorContextValue}>
      <Group align="start">
        <CastBoardWithTrackers
          isEnded={isEnded}
          game={fullParsedGame}
          pasta={pasta}
          countPosition={countPosition}
          showRecentGames={showRecentGames}
          generalGoals={generalGoals}
          font={font}
          iconType={iconSet}
          players={players}
          areGeneralGoalsHidden={isHiddenForWatch}
          boardState={boardState}
          boardView={boardView}
          subcategoryIdToName={subcategoryIdToName}
          playedGameState={playedGameState}
          allMembers={allMembers}
          boardCover={
            isHiddenForWatch ? (
              <NotStartedBoardCover />
            ) : (
              <SyncedTimerBoardCover
                isCast={true}
                timerState={timerState}
                isBoardVisibleByDefault={!hideByDefault}
                forceReveal={forceReveal}
              />
            )
          }
          gameList={gameList}
          gameToGoals={gameToGoals}
          shownDifficulties={shownDifficulties}
          generals={generals}
          onClickSquare={setEditingIndex}
          tiebreakWinner={
            matchResult.length > 0 && matchResult[0].winType === "Tiebreak"
              ? matchResult[0].color
              : null
          }
        />
        <Stack gap={8}>
          <Group justify="space-between">
            <Text
              style={{
                alignSelf: "center",
                fontVariantNumeric: "tabular-nums",
                fontSize: "23px",
              }}
            >
              <SyncedTimer timerState={timerState} />
            </Text>
            {sendEvents != null && userId != null && (
              <Group>
                {isEnded ? (
                  <Button
                    disabled={true}
                    color="red"
                    leftSection={<IconFlagCheck />}
                  >
                    End
                  </Button>
                ) : (
                  <EndMatchPopover
                    isCast={true}
                    userId={userId}
                    hasCasters={true}
                    sendEvents={sendEvents}
                    button={
                      <Button color="red" leftSection={<IconFlagCheck />}>
                        End
                      </Button>
                    }
                  />
                )}
                <StartPauseButton
                  disabled={isEnded}
                  timerState={timerState}
                  isCast={true}
                  userId={userId}
                  onCountdownStart={() => setIsDetecting(true)}
                  sendEvents={sendEvents}
                />
              </Group>
            )}
          </Group>
          <Feed
            feed={feed}
            boardStateParams={boardStateParams}
            userId={userId}
            members={allMembers}
            players={players}
            squareNames={allSquareNames}
            isPlay={false}
            isRelativeTime={isRelativeTimeCast}
            style={{ height: `${boardHeight - 44}px` }}
            sendEvents={sendEvents}
            initialDuration={initialDuration}
          />
        </Stack>
        {showGameSelector ? (
          <Stack gap={8}>
            <Group wrap="wrap" w={268} gap={8} justify="space-between">
              {players.map((player) => {
                const activeId = playedGameState.getActiveId(player.userId);
                const activeGame =
                  activeId == null
                    ? null
                    : (subcategoryIdToName.get(activeId) ?? null);
                return (
                  <Tooltip key={player.userId} label={player.name}>
                    <div>
                      <GameSelector
                        disabledReason={
                          canAddSubcategory
                            ? undefined
                            : "Current games can be selected after the match has started"
                        }
                        color={player.color}
                        game={activeGame}
                        onChange={
                          addSubcategoryName == null
                            ? null
                            : async (newGame: ProperGame | null) =>
                                await addSubcategoryName(player.userId, newGame)
                        }
                        terminalCodes={terminalCodes}
                        gameList={gameList}
                      />
                    </div>
                  </Tooltip>
                );
              })}
            </Group>
            {isHiddenForWatch ? null : generalGoals.length > 0 ? (
              getCard(generalGoals[0], boardHeight - gameSelectorHeight)
            ) : (
              <InfoCard
                title="Multi-goal games"
                style={{ height: `${boardHeight - gameSelectorHeight}px` }}
              >
                <Stack gap={4}>
                  {multiGoalGameElements.length > 0
                    ? multiGoalGameElements
                    : "No multi-goal games on this card!"}
                </Stack>
              </InfoCard>
            )}
          </Stack>
        ) : isHiddenForWatch ? null : generalGoals.length > 0 ? (
          getCard(generalGoals[0], boardHeight)
        ) : (
          <InfoCard
            title="Multi-goal games"
            style={{ height: `${boardHeight}px` }}
          >
            <Stack gap={4}>
              {multiGoalGameElements.length > 0
                ? multiGoalGameElements
                : "No multi-goal games on this card!"}
            </Stack>
          </InfoCard>
        )}
        {!isHiddenForWatch && generalGoals.length > 0 && (
          <Group w="100%">
            {generalGoals.slice(1).map((g) => getCard(g, null))}
            <InfoCard
              title="Multi-goal games"
              style={{ height: `300px` }}
              width={205}
            >
              <Stack gap={4}>
                {multiGoalGameElements.length > 0
                  ? multiGoalGameElements
                  : "No multi-goal games on this card!"}
              </Stack>
            </InfoCard>
          </Group>
        )}
      </Group>
      <CastSettings
        userId={userId}
        shownDifficulties={shownDifficulties}
        setShownDifficulties={setShownDifficulties}
        sortType={sortType}
        setSortType={setSortType}
        iconType={iconSet}
        iconSets={iconSets}
        setIconType={setIconType}
        hideByDefault={hideByDefault}
        setHideByDefault={setHideByDefault}
        soundChoices={soundChoices}
        setSoundChoices={setSoundChoices}
        generalCounts={generals}
        generalGoals={generalGoals}
        showGameSelector={showGameSelector}
        setShowGameSelector={setShowGameSelector}
        showRecentGames={showRecentGames}
        setShowRecentGames={setShowRecentGames}
        addSubcategoryName={addSubcategoryName}
        isDetecting={isDetecting}
        setIsDetecting={setIsDetecting}
        gameToGoals={gameToGoals}
        setGeneralGameCount={setGeneralGameCount}
        countPosition={countPosition}
        setCountPosition={setCountPosition}
        font={font}
        setFont={setFont}
        timerState={timerState}
        players={players}
        casters={casters}
        sendEvents={sendEvents}
        members={allMembers}
        playedGameState={playedGameState}
        subcategoryIdToName={subcategoryIdToName}
        isUfo50GameList={isUfo50GameList}
        gameId={game.id}
        layouts={layouts}
      />
      {sendEvents != null && userId != null && editingIndex != null && (
        <EditSquare
          userId={userId}
          sendEvents={sendEvents}
          boardState={boardState}
          squareNames={squareNames}
          editingIndex={editingIndex}
          setEditingIndex={setEditingIndex}
          isLockout={isLockout}
        />
      )}
      {reconnectModal}
    </RightClickBehaviorContext.Provider>
  );
}
