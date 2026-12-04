import { Difficulty, DIFFICULTY_NAMES, ORDERED_DIFFICULTY } from "@/app/goals";
import {
  Accordion,
  Alert,
  Button,
  Checkbox,
  Drawer,
  Input,
  SegmentedControl,
  Stack,
  Text,
} from "@mantine/core";
import { IconAlertSquareRounded, IconSettings } from "@tabler/icons-react";
import { useState } from "react";
import ColorSelector from "../common/ColorSelector";
import NotificationsSection, {
  SetSoundChoices,
  SoundChoices,
} from "../common/NotificationsSection";
import { Font } from "@/app/font/useFont";
import FontSelector from "@/app/font/FontSelector";
import SelectRightClickBehavior from "@/app/settings/SelectRightClickBehavior";
import { SyncedTimerState } from "../common/useSyncedTimer";
import TimerSection from "../common/TimerSection";
import RevealSection from "./RevealSection";
import { useShouldShortenContext } from "@/app/settings/ShouldShortenContext";
import { useShouldSplitGameNameContext } from "@/app/settings/ShouldSplitGameNameContext";
import { useRelativeTimeContext } from "@/app/settings/RelativeTimeContext";
import GeneralSection, {
  GeneralSettings,
  GeneralSetters,
} from "./GeneralSection";
import { FeedPlayerColorChange, NewFeedItem } from "@/app/fetchFeed";
import PlayerMembersSection from "./PlayerMembersSection";
import {
  PlayerMember,
  CasterMember,
  GenericMember,
} from "../common/useMembers";
import { useServerOffsetContext } from "../ServerOffsetContext";
import BottomSection from "../common/BottomSection";
import UndoClaimSection, { UndoableClaim } from "./UndoClaimSection";
import { PlayerTrackerRestrictions } from "@/app/generator/ufoGenerator";
import { authClient } from "@/app/authClient";
import { BingosyncColor } from "@/app/color";

type Props = {
  userId: number;
  color: BingosyncColor;
  shownDifficulties: ReadonlyArray<Difficulty>;
  setShownDifficulties: (newShown: ReadonlyArray<Difficulty>) => unknown;
  soundChoices: SoundChoices;
  setSoundChoices: SetSoundChoices;
  isMobile: boolean;
  showGeneralTracker: boolean;
  setShowGeneralTracker: (newShown: boolean) => unknown;
  font: Font;
  setFont: (newFont: Font) => unknown;
  timerState: SyncedTimerState;
  forceReveal: () => unknown;
  generalSettings: GeneralSettings;
  restrictions: PlayerTrackerRestrictions;
  generalSetters: GeneralSetters;
  sendEvents: (newEvent: ReadonlyArray<NewFeedItem>) => Promise<boolean>;
  players: ReadonlyArray<PlayerMember>;
  casters: ReadonlyArray<CasterMember>;
  members: ReadonlyMap<number, GenericMember>;
  // null unless the game has layers
  undoableClaims: null | ReadonlyArray<UndoableClaim>;
};

export default function PlaySettings({
  userId,
  color,
  shownDifficulties,
  setShownDifficulties,
  soundChoices,
  setSoundChoices,
  isMobile,
  showGeneralTracker,
  setShowGeneralTracker,
  font,
  setFont,
  timerState,
  forceReveal,
  restrictions,
  generalSetters,
  generalSettings,
  sendEvents,
  players,
  casters,
  members,
  undoableClaims,
}: Props) {
  const [isShown, setIsShown] = useState(color == null);
  const { getServerMsFromClientMs } = useServerOffsetContext();
  const { shouldShortenPlay, setShouldShortenPlay } = useShouldShortenContext();
  const { shouldSplitGameNamePlay, setShouldSplitGameNamePlay } =
    useShouldSplitGameNameContext();
  const { isRelativeTimePlay, setIsRelativeTimePlay } =
    useRelativeTimeContext();
  return (
    <>
      <Button
        leftSection={<IconSettings size={16} />}
        onClick={() => setIsShown(true)}
        style={{ flex: 1 }}
      >
        Tools
      </Button>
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
            <Accordion multiple={true}>
              <Accordion.Item value="color">
                <Accordion.Control>Select Color</Accordion.Control>
                <Accordion.Panel>
                  <ColorSelector
                    label={null}
                    color={color}
                    setColor={async (newColor: BingosyncColor) => {
                      const event: FeedPlayerColorChange = {
                        type: "player_color_change",
                        userId,
                        playerColor: newColor,
                        time: getServerMsFromClientMs(Date.now()) / 1000,
                      };
                      await Promise.all([
                        authClient.updateUser({ color: newColor }),
                        sendEvents([event]),
                      ]);
                    }}
                  />
                </Accordion.Panel>
              </Accordion.Item>
              {undoableClaims != null && sendEvents != null && (
                <UndoClaimSection
                  claims={undoableClaims}
                  sendEvents={sendEvents}
                  userId={userId}
                  selectedColor={color}
                />
              )}
              <PlayerMembersSection players={players} casters={casters} />
              <TimerSection
                userId={userId}
                timerState={timerState}
                isMobile={isMobile}
                sendEvents={sendEvents}
              />
              <RevealSection forceReveal={forceReveal} />
              <NotificationsSection
                soundChoices={soundChoices}
                setSoundChoices={setSoundChoices}
              />
              <Accordion.Item value="display">
                <Accordion.Control>Display Settings</Accordion.Control>
                <Accordion.Panel>
                  <Stack>
                    <Checkbox
                      checked={shouldShortenPlay}
                      onChange={(event) =>
                        setShouldShortenPlay(event.target.checked)
                      }
                      label="Show shortened goal text when possible"
                    />
                    {shouldShortenPlay && (
                      <Alert color="yellow" icon={<IconAlertSquareRounded />}>
                        Shortened goals may leave out important information.
                        <br />
                        You should only use shortened goal text if you are
                        comfortable with the entire goal set.
                      </Alert>
                    )}
                    <Checkbox
                      checked={shouldSplitGameNamePlay}
                      onChange={(event) =>
                        setShouldSplitGameNamePlay(event.target.checked)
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
                        value={isRelativeTimePlay ? "relative" : "absolute"}
                        onChange={(value) =>
                          setIsRelativeTimePlay(value === "relative")
                        }
                      />
                    </Input.Wrapper>
                    <Text size="sm">Display difficulty tags for:</Text>
                    {ORDERED_DIFFICULTY.filter(
                      (difficulty) =>
                        restrictions.allowed_difficulty_tags == null ||
                        restrictions.allowed_difficulty_tags.includes(
                          difficulty,
                        ),
                    ).map((difficulty) => (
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
                    <FontSelector font={font} setFont={setFont} />
                    <SelectRightClickBehavior
                      label="Square right click behavior"
                      isCast={false}
                    />
                  </Stack>
                </Accordion.Panel>
              </Accordion.Item>
              <GeneralSection
                generalSettings={generalSettings}
                generalSetters={generalSetters}
                restrictions={restrictions}
                showGeneralTracker={showGeneralTracker}
                setShowGeneralTracker={setShowGeneralTracker}
              />
            </Accordion>
            <BottomSection
              userId={userId}
              members={members}
              isCast={false}
              isMobile={false}
              sendEvents={sendEvents}
            />
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    </>
  );
}
