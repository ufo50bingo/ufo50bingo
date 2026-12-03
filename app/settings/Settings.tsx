"use client";

import { IconAlertSquareRounded, IconMoon, IconSun } from "@tabler/icons-react";
import {
  Alert,
  Center,
  Checkbox,
  Container,
  MantineColorScheme,
  NativeSelect,
  SegmentedControl,
  Stack,
  Table,
  useMantineColorScheme,
} from "@mantine/core";
import { NextGoalChoice, useAppContext } from "../AppContextProvider";
import ExportCSV from "./ExportCSV";
import ImportCSV from "./ImportCSV";
import MigrateHistory from "./MigrateHistory";
import SelectRightClickBehavior from "./SelectRightClickBehavior";
import { useShouldShortenContext } from "./ShouldShortenContext";
import { useShouldSplitGameNameContext } from "./ShouldSplitGameNameContext";
import { authClient } from "../authClient";
import SignOutButton from "./SignOutButton";

export default function Settings() {
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const { nextGoalChoice, setNextGoalChoice } = useAppContext();
  const { shouldShortenPlay, setShouldShortenPlay } = useShouldShortenContext();
  const { shouldSplitGameNamePlay, setShouldSplitGameNamePlay } =
    useShouldSplitGameNameContext();
  const { data: session } = authClient.useSession();
  return (
    <Container my="md">
      <Table variant="vertical" withTableBorder>
        <Table.Tbody>
          <Table.Tr>
            <Table.Th>Next goal choice</Table.Th>
            <Table.Td>
              <NativeSelect
                value={nextGoalChoice}
                onChange={(event) =>
                  setNextGoalChoice(event.currentTarget.value as NextGoalChoice)
                }
                data={[
                  { label: "Fully random", value: NextGoalChoice.RANDOM },
                  {
                    label: "Prefer goals with fewer attempts",
                    value: NextGoalChoice.PREFER_FEWER_ATTEMPTS,
                  },
                ]}
              />
            </Table.Td>
          </Table.Tr>

          <Table.Tr>
            <Table.Th>Export Attempts CSV</Table.Th>
            <Table.Td>
              <ExportCSV />
            </Table.Td>
          </Table.Tr>

          <Table.Tr>
            <Table.Th>Import Attempts CSV</Table.Th>
            <Table.Td>
              <ImportCSV />
            </Table.Td>
          </Table.Tr>

          <Table.Tr>
            <Table.Th>Migrate history for renamed goals</Table.Th>
            <Table.Td>
              <MigrateHistory />
            </Table.Td>
          </Table.Tr>

          <Table.Tr>
            <Table.Th>Theme</Table.Th>
            <Table.Td>
              <SegmentedControl
                value={colorScheme}
                onChange={(newTheme) =>
                  setColorScheme(newTheme as MantineColorScheme)
                }
                data={[
                  {
                    label: (
                      <Center>
                        <IconMoon stroke={1.5} />
                        <span>Dark</span>
                      </Center>
                    ),
                    value: "dark",
                  },
                  {
                    label: (
                      <Center>
                        <IconSun stroke={1.5} />
                        <span>Light</span>
                      </Center>
                    ),
                    value: "light",
                  },
                ]}
              />
            </Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Th>Shorten goal text when possible</Table.Th>
            <Table.Td>
              <Stack>
                <Checkbox
                  checked={shouldShortenPlay}
                  onChange={(event) =>
                    setShouldShortenPlay(
                      event.target.checked,
                    )
                  }
                  label="Show shortened goal text when possible"
                />
                {shouldShortenPlay && <Alert color="yellow" icon={<IconAlertSquareRounded />}>
                  Shortened goals may leave out important information.<br />
                  You should only use shortened goal text if you are comfortable with the entire goal set.
                </Alert>}
              </Stack>
            </Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Th>Separate game name</Table.Th>
            <Table.Td>
              <Checkbox
                checked={shouldSplitGameNamePlay}
                onChange={(event) =>
                  setShouldSplitGameNamePlay(event.target.checked)
                }
                label="Show game name separately from goal text"
              />
            </Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Th>Square right click behavior</Table.Th>
            <Table.Td>
              <SelectRightClickBehavior isCast={false} />
            </Table.Td>
          </Table.Tr>
          {session != null && (
            <Table.Tr>
              <Table.Th>Sign out</Table.Th>
              <Table.Td>
                <SignOutButton
                  isAnonymous={session.user.isAnonymous === true}
                />
              </Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>
    </Container>
  );
}
