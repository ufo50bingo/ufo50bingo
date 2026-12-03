import { Accordion, Alert, Checkbox, Select, Stack, Text } from "@mantine/core";
import { IconAlertSquareRounded } from "@tabler/icons-react";
import { DIFFICULTY_NAMES, ORDERED_DIFFICULTY } from "../goals";
import { pickIconSet } from "../room/[id]/cast/iconSets";
import type { DisplaySettings } from "../stream/draftStreamLayout";

type Props = {
  displaySettings: DisplaySettings;
  onChange: (displaySettings: DisplaySettings) => void;
  iconSets: ReadonlyArray<string>;
};

export default function DisplaySettingsSection({
  displaySettings,
  onChange,
  iconSets,
}: Props) {
  const { shortenGoals, shouldSplitGameName, shownDifficulties } =
    displaySettings;
  return (
    <Accordion.Item value="display">
      <Accordion.Control>Display Settings</Accordion.Control>
      <Accordion.Panel>
        <Stack>
          <Checkbox
            checked={shortenGoals}
            onChange={(event) =>
              onChange({
                ...displaySettings,
                shortenGoals: event.currentTarget.checked,
              })
            }
            label="Show shortened goal text when available"
          />
          {shortenGoals && (
            <Alert color="yellow" icon={<IconAlertSquareRounded />}>
              Shortened goals may leave out important information.
              <br />
              You should only use shortened goal text if you{" "}
              <strong>and any viewers of your stream</strong> are comfortable
              with the entire goal set.
            </Alert>
          )}
          <Checkbox
            checked={shouldSplitGameName}
            onChange={(event) =>
              onChange({
                ...displaySettings,
                shouldSplitGameName: event.currentTarget.checked,
              })
            }
            label="Show game name separately from goal text"
          />
          <Text size="sm">Display difficulty tags for:</Text>
          {ORDERED_DIFFICULTY.map((difficulty) => (
            <Checkbox
              key={difficulty}
              checked={shownDifficulties.includes(difficulty)}
              onChange={(event) =>
                onChange({
                  ...displaySettings,
                  shownDifficulties: event.currentTarget.checked
                    ? [...shownDifficulties, difficulty]
                    : shownDifficulties.filter((d) => d !== difficulty),
                })
              }
              label={DIFFICULTY_NAMES[difficulty]}
            />
          ))}
          {iconSets.length > 1 && (
            <Select
              label="Icon type"
              data={iconSets}
              value={pickIconSet(displaySettings.iconSet, iconSets)}
              onChange={(iconSet) => {
                if (iconSet != null) {
                  onChange({ ...displaySettings, iconSet });
                }
              }}
            />
          )}
        </Stack>
      </Accordion.Panel>
    </Accordion.Item>
  );
}
