import { ORDERED_DIFFICULTY, DIFFICULTY_NAMES, Difficulty } from "@/app/goals";
import {
  Accordion,
  Affix,
  Alert,
  Button,
  Checkbox,
  Drawer,
  Input,
  SegmentedControl,
  Select,
  Stack,
  Text,
} from "@mantine/core";
import { IconAlertSquareRounded, IconSettings } from "@tabler/icons-react";
import { useState } from "react";
import { IconType, SortType } from "./useLocalState";
import NotificationsSection, {
  SetSoundChoices,
  SoundChoices,
} from "../common/NotificationsSection";
import { GeneralCounts } from "./CastPage";
import { GeneralItem } from "./Cast";
import { Font } from "@/app/font/useFont";
import FontSelector from "@/app/font/FontSelector";

import { SyncedTimerState } from "../common/useSyncedTimer";
import TimerSection from "../common/TimerSection";
import { useShouldShortenContext } from "@/app/settings/ShouldShortenContext";
import { useShouldSplitGameNameContext } from "@/app/settings/ShouldSplitGameNameContext";
import { useRelativeTimeContext } from "@/app/settings/RelativeTimeContext";
import AutoGameSection from "./AutoGameSection";
import BrowserSourceSection from "./BrowserSourceSection";
import type { LayoutSummary } from "@/app/layout/fetchUserLayouts";
import { CountChange } from "./useSyncedState";
import { GameToGoals } from "./findAllGames";
import SelectRightClickBehavior from "@/app/settings/SelectRightClickBehavior";
import {
  CasterMember,
  GenericMember,
  PlayerMember,
} from "../common/useMembers";
import CasterMembersSection from "../common/CasterMembersSection";
import { NewFeedItem } from "@/app/fetchFeed";
import BottomSection from "../common/BottomSection";
import PlayedGameState from "./PlayedGameState";
import { TCountPosition } from "./useCountPosition";

type Props = {
  userId: null | number;
  shownDifficulties: ReadonlyArray<Difficulty>;
  setShownDifficulties: (newShown: ReadonlyArray<Difficulty>) => unknown;
  sortType: SortType;
  setSortType: (newSortType: SortType) => unknown;
  iconType: IconType;
  iconSets: ReadonlyArray<IconType>;
  setIconType: (newIconType: IconType) => unknown;
  hideByDefault: boolean;
  setHideByDefault: (newHideByDefault: boolean) => unknown;
  soundChoices: SoundChoices;
  setSoundChoices: SetSoundChoices;
  generalCounts: GeneralCounts;
  generalGoals: ReadonlyArray<GeneralItem>;
  showGameSelector: boolean;
  setShowGameSelector: (newShowGameSelector: boolean) => unknown;
  showRecentGames: boolean;
  setShowRecentGames: (newShowRecentGames: boolean) => unknown;
  playedGameState: PlayedGameState;
  addSubcategoryName:
    null | ((userId: number, newGame: null | string) => unknown);
  isDetecting: boolean;
  setIsDetecting: (newIsDetecting: boolean) => unknown;
  gameToGoals: GameToGoals;
  setGeneralGameCount: null | ((change: CountChange) => unknown);
  countPosition: TCountPosition;
  setCountPosition: (newCountPosition: TCountPosition) => unknown;
  font: Font;
  setFont: (newFont: Font) => unknown;
  timerState: SyncedTimerState;
  players: ReadonlyArray<PlayerMember>;
  casters: ReadonlyArray<CasterMember>;
  sendEvents:
    null | ((newEvent: ReadonlyArray<NewFeedItem>) => Promise<boolean>);
  members: ReadonlyMap<number, GenericMember>;
  subcategoryIdToName: ReadonlyMap<number, string>;
  isUfo50GameList: boolean;
  gameId: number;
  layouts: null | ReadonlyArray<LayoutSummary>;
};

export default function CastSettings({
  userId,
  shownDifficulties,
  setShownDifficulties,
  sortType,
  setSortType,
  iconType,
  iconSets,
  setIconType,
  hideByDefault,
  setHideByDefault,
  soundChoices,
  setSoundChoices,
  generalCounts,
  generalGoals,
  showGameSelector,
  setShowGameSelector,
  showRecentGames,
  setShowRecentGames,
  playedGameState,
  addSubcategoryName,
  isDetecting,
  setIsDetecting,
  gameToGoals,
  setGeneralGameCount,
  countPosition,
  setCountPosition,
  font,
  setFont,
  timerState,
  players,
  casters,
  sendEvents,
  members,
  subcategoryIdToName,
  isUfo50GameList,
  gameId,
  layouts,
}: Props) {
  const [isShown, setIsShown] = useState(false);
  const { shouldShortenCast, setShouldShortenCast } = useShouldShortenContext();
  const { shouldSplitGameNameCast, setShouldSplitGameNameCast } =
    useShouldSplitGameNameContext();
  const { isRelativeTimeCast, setIsRelativeTimeCast } =
    useRelativeTimeContext();
  return (
    <>
      <Affix position={{ top: 6, right: 6 }}>
        <Button
          leftSection={<IconSettings size={16} />}
          onClick={() => setIsShown(true)}
          size="xs"
        >
          Tools
        </Button>
      </Affix>
      <Drawer.Root
        position="right"
        opened={isShown}
        onClose={() => setIsShown(false)}
        size={300}
        keepMounted={true}
      >
        <Drawer.Overlay backgroundOpacity={0} />
        <Drawer.Content style={{ boxShadow: "-0.2em 0 0.4em black" }}>
          <Drawer.Header>
            <Drawer.Title>Tools</Drawer.Title>
            <Drawer.CloseButton />
          </Drawer.Header>
          <Drawer.Body p={0}>
            <Accordion multiple={true} defaultValue={["members"]}>
              <CasterMembersSection
                players={players}
                casters={casters}
                isMobile={false}
                isCast={true}
                sendEvents={sendEvents}
              />
              {sendEvents != null && userId != null && (
                <TimerSection
                  userId={userId}
                  timerState={timerState}
                  isMobile={false}
                  sendEvents={sendEvents}
                />
              )}
              <Accordion.Item value="display">
                <Accordion.Control>Display Settings</Accordion.Control>
                <Accordion.Panel>
                  <Stack>
                    <Stack>
                      <Checkbox
                        checked={shouldShortenCast}
                        onChange={(event) =>
                          setShouldShortenCast(event.target.checked)
                        }
                        label="Show shortened goal text when available"
                      />
                      {shouldShortenCast && (
                        <Alert color="yellow" icon={<IconAlertSquareRounded />}>
                          Shortened goals may leave out important information.
                          <br />
                          You should only use shortened goal text if you{" "}
                          <strong>and any viewers of your stream</strong> are
                          comfortable with the entire goal set.
                          <br />
                        </Alert>
                      )}
                      <Checkbox
                        checked={shouldSplitGameNameCast}
                        onChange={(event) =>
                          setShouldSplitGameNameCast(event.target.checked)
                        }
                        label="Show game name separately from goal text"
                      />
                      <Input.Wrapper label="Feed time format">
                        <SegmentedControl
                          fullWidth
                          data={[
                            { value: "absolute", label: "Absolute" },
                            { value: "relative", label: "Relative" },
                          ]}
                          value={isRelativeTimeCast ? "relative" : "absolute"}
                          onChange={(value) =>
                            setIsRelativeTimeCast(value === "relative")
                          }
                        />
                      </Input.Wrapper>
                      <Text size="sm">Display difficulty tags for:</Text>
                      {ORDERED_DIFFICULTY.map((difficulty) => (
                        <Checkbox
                          key={difficulty}
                          checked={shownDifficulties.includes(difficulty)}
                          onChange={(event) =>
                            setShownDifficulties(
                              event.currentTarget.checked
                                ? [...shownDifficulties, difficulty]
                                : shownDifficulties.filter(
                                    (d) => d !== difficulty,
                                  ),
                            )
                          }
                          label={DIFFICULTY_NAMES[difficulty]}
                        />
                      ))}
                    </Stack>
                    <Select
                      label="Sort type"
                      data={[
                        { value: "fast", label: "Fastest" },
                        { value: "alphabetical", label: "Alphabetical" },
                        { value: "chronological", label: "Chronological" },
                      ]}
                      value={sortType}
                      onChange={(newSortType: string | null) =>
                        setSortType((newSortType ?? "fast") as SortType)
                      }
                    />
                    {iconSets.length > 1 && (
                      <Select
                        label="Icon type"
                        data={iconSets}
                        value={iconType}
                        onChange={(newIconType: string | null) => {
                          if (newIconType != null) {
                            setIconType(newIconType);
                          }
                        }}
                      />
                    )}
                    <Select
                      label="Count position"
                      data={[
                        { value: "side_by_side", label: "Side-by-side" },
                        { value: "inset", label: "Inset" },
                      ]}
                      value={countPosition}
                      onChange={(newCountPosition: string | null) =>
                        setCountPosition(
                          (newCountPosition ??
                            "side_by_side") as TCountPosition,
                        )
                      }
                    />
                    <FontSelector font={font} setFont={setFont} />
                    <SelectRightClickBehavior
                      label="Square right click behavior"
                      isCast={true}
                    />
                    <Checkbox
                      label="Hide board by default"
                      checked={hideByDefault}
                      onChange={(event) =>
                        setHideByDefault(event.target.checked)
                      }
                    />
                    <Checkbox
                      label="Show current game selectors"
                      checked={showGameSelector}
                      onChange={(event) =>
                        setShowGameSelector(event.target.checked)
                      }
                    />
                    <Checkbox
                      label="Show recent games"
                      checked={showRecentGames}
                      onChange={(event) =>
                        setShowRecentGames(event.target.checked)
                      }
                    />
                  </Stack>
                </Accordion.Panel>
              </Accordion.Item>
              <NotificationsSection
                soundChoices={soundChoices}
                setSoundChoices={setSoundChoices}
              />
              {layouts != null && (
                <BrowserSourceSection gameId={gameId} layouts={layouts} />
              )}
              {isUfo50GameList &&
                sendEvents != null &&
                addSubcategoryName != null &&
                setGeneralGameCount != null && (
                  <AutoGameSection
                    playedGameState={playedGameState}
                    subcategoryIdToName={subcategoryIdToName}
                    addSubcategoryName={addSubcategoryName}
                    isDetecting={isDetecting}
                    setIsDetecting={setIsDetecting}
                    generalGoals={generalGoals}
                    generalCounts={generalCounts}
                    gameToGoals={gameToGoals}
                    setGeneralGameCount={setGeneralGameCount}
                    players={players}
                  />
                )}
            </Accordion>
            {sendEvents != null && userId != null && (
              <BottomSection
                userId={userId}
                members={members}
                isCast={true}
                isMobile={false}
                sendEvents={sendEvents}
              />
            )}
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    </>
  );
}
