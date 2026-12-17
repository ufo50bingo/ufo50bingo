"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { IconCheck, IconExclamationMark } from "@tabler/icons-react";
import {
  Alert,
  Anchor,
  Button,
  Card,
  Checkbox,
  Chip,
  Group,
  List,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  Tooltip,
} from "@mantine/core";
import GameChecker from "./GameChecker";
import { METADATA, SELECTOR_DATA, Variant } from "../pastas/metadata";
import createMatch from "./createMatch";
import { db } from "../db";
import Link from "next/link";
import ufoGenerator, { Counts, UFOPasta } from "../generator/ufoGenerator";
import UFODifficultySelectors from "./UFODifficultySelectors";
import UFODraftCreator, { DraftBoard } from "./UFODraftCreator";
import useLocalEnum from "../localStorage/useLocalEnum";
import validateStr from "../generator/validateStr";
import getFilteredDifficulties from "./getFilteredDifficulties";
import FiltersModal, { FilterInfo } from "./FiltersModal";
import { getRoomLink } from "../roomApi";
import ufoDoubleGenerator from "../generator/ufoDoubleGenerator";
import findGoal from "../findGoal";
import BoardSizeSelectors from "./BoardSizeSelectors";
import getDefaultDifficultyCounts, {
  getDefaultLayerCounts,
  getLayeredFormatCounts,
} from "./getDefaultDifficultyCounts";
import generatePassword from "./generatePassword";

type CustomType = "ufo" | "fixed_board";

const FORMAT_OPTIONS = [
  "Normal",
  "Draft",
  "6x6",
  "Layered",
  "Custom",
  "Double",
] as const;
type Format = (typeof FORMAT_OPTIONS)[number];

const FORMAT_DESCRIPTIONS: Partial<Record<Format, string>> = {
  Draft:
    "Players take turns drafting and banning games, then play a match where each player's choices are equally represented on the board.",
  Layered:
    "Each square is a stack of several goals. Whenever a goal is completed, the layer below it is revealed. To lock a square, you must claim two goals in a row, or claim the final layer!",
  Double: "Creates two rooms with no shared games between them.",
};

type Props = {
  visible: boolean;
};

const DEFAULT_FILTER_INFO: FilterInfo = {
  selectedIds: new Set(),
  excludedGames: new Set(),
};

export type BoardSize = {
  rows: number;
  cols: number;
  lockSquare: boolean;
  layers: number;
  layerRevealSeconds: number;
};

export default function NonLeagueMatch({ visible }: Props) {
  const [isFilterModalShown, setIsFilterModalShown] = useState(false);
  const [checkerSort, setCheckerSort] = useLocalEnum({
    key: "checker-sort",
    defaultValue: "chronological",
    options: ["chronological", "alphabetical"],
  });
  const [variant, setVariant] = useState<Variant>(METADATA[0].name);
  const [custom, setCustom] = useState("");
  const [fixedBoard, setFixedBoard] = useState("");
  const [uncheckedGames, setUncheckedGames] = useState<Set<string>>(new Set());
  const [numPlayers, setNumPlayers] = useState(2);
  const [draftCheckState, setDraftCheckState] = useState<Map<string, number>>(
    new Map(),
  );

  const [draft, setDraft] = useState<null | DraftBoard>(null);
  const [rawFormat, setFormat] = useState<Format>("Normal");
  const [allFilterInfo, setAllFilterInfo] = useState<
    ReadonlyMap<string, FilterInfo>
  >(new Map());

  const filterInfo = allFilterInfo.get(variant) ?? DEFAULT_FILTER_INFO;
  const setFilterInfo = useCallback(
    (newFilterInfo: FilterInfo) => {
      setAllFilterInfo((prevAllFilterInfo) => {
        const newMap = new Map(prevAllFilterInfo.entries());
        newMap.set(variant, newFilterInfo);
        return newMap;
      });
    },
    [variant],
  );

  const [roomName, setRoomName] = useState("");

  const [requirePassword, setRequirePassword] = useState(false);
  const [passwordRaw, setPassword] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPassword(generatePassword());
  }, []);
  const password = requirePassword ? passwordRaw : null;

  const [isLockout, setIsLockout] = useState(true);
  const [isPublic, setIsPublic] = useState(true);
  const [isCreationInProgress, setIsCreationInProgress] = useState(false);
  const [createdPassword, setCreatedPassword] = useState<null | string>(null);
  const [createdIds, setCreatedIds] = useState<ReadonlyArray<string>>([]);
  const [error, setError] = useState<Error | null>(null);
  const [customType, setCustomType] = useState<CustomType>("ufo");

  const [boardSize, setBoardSizeRaw] = useState<BoardSize>({
    rows: 5,
    cols: 5,
    lockSquare: true,
    layers: 1,
    layerRevealSeconds: 10,
  });
  const [difficultyCounts, setDifficultyCounts] = useState<{
    [name: string]: ReadonlyArray<Counts>;
  }>({});
  const setBoardSize = useCallback((newBoardSize: BoardSize) => {
    setBoardSizeRaw((prevBoardSize: BoardSize) => {
      if (
        prevBoardSize.rows !== newBoardSize.rows ||
        prevBoardSize.cols !== newBoardSize.cols ||
        prevBoardSize.layers !== newBoardSize.layers
      ) {
        setDifficultyCounts({});
      }
      return newBoardSize;
    });
  }, []);

  const metadata = METADATA.find((d) => d.name === variant)!;

  const { customUfo, customUfoErrors, customUfoWarnings } = useMemo(() => {
    if (custom === "") {
      return { customUfo: null, customUfoErrors: [], customUfoWarnings: [] };
    }
    const result = validateStr(custom);
    return {
      customUfo: result.pasta,
      customUfoErrors: result.errors,
      customUfoWarnings: result.warnings,
    };
  }, [custom]);

  const formatPasta = metadata.type === "Custom" ? customUfo : metadata.pasta;
  // only some pastas have counts for the Layered format
  const layeredCounts =
    formatPasta != null ? getLayeredFormatCounts(formatPasta) : null;

  const format =
    metadata.name === "10 Cherry Race"
      ? "Custom"
      : rawFormat === "Layered" && layeredCounts == null
        ? "Normal"
        : rawFormat;

  const actualRows =
    rawFormat === "Custom" ||
    rawFormat === "Draft" ||
    (metadata.type === "Custom" && customType === "fixed_board")
      ? boardSize.rows
      : rawFormat === "6x6"
        ? 6
        : 5;

  const actualCols =
    rawFormat === "Custom" ||
    rawFormat === "Draft" ||
    (metadata.type === "Custom" && customType === "fixed_board")
      ? boardSize.cols
      : rawFormat === "6x6"
        ? 6
        : 5;

  const initialDuration = actualRows * actualCols > 25 ? -180 : -120;

  // layers need lockout
  const actualIsLockout = isLockout || format === "Layered";

  const canChooseFormat =
    (metadata.type === "UFO" ||
      (metadata.type === "Custom" &&
        customUfo != null &&
        customType === "ufo")) &&
    metadata.name !== "10 Cherry Race";

  // only formats that show the board size section
  const canHaveLayers =
    isLockout &&
    (format === "Custom" ||
      format === "Draft" ||
      (metadata.type === "Custom" && customType === "fixed_board"));
  const layers = canHaveLayers ? boardSize.layers : 1;
  const getCustomCounts = (pasta: UFOPasta): ReadonlyArray<Counts> =>
    getDefaultLayerCounts(pasta, actualRows, actualCols, layers).map(
      (counts, layer) => difficultyCounts[metadata.name]?.[layer] ?? counts,
    );

  const getSerializedPasta = (): ReadonlyArray<string> => {
    const getUFOPastaWithCustomSelectors = (
      pasta: UFOPasta,
    ): ReadonlyArray<string> => {
      const countsFor6x6 = getDefaultDifficultyCounts(
        pasta,
        actualRows,
        actualCols,
      );
      const formatCounts =
        format === "Layered"
          ? layeredCounts!
          : [format === "6x6" ? countsFor6x6 : pasta.category_counts];
      if (format !== "Custom" && !metadata.hasFilters) {
        return ufoGenerator(pasta, actualRows, actualCols, formatCounts);
      }
      const finalUncheckedGames =
        metadata.hasFilters && format === "Custom"
          ? uncheckedGames.union(filterInfo.excludedGames)
          : format === "Custom"
            ? uncheckedGames
            : filterInfo.excludedGames;
      let goals = ufoGenerator(
        {
          ...pasta,
          goals: getFilteredDifficulties(pasta.goals, finalUncheckedGames),
        },
        actualRows,
        actualCols,
        format === "Custom" ? getCustomCounts(pasta) : formatCounts,
      );
      if (metadata.name === "10 Cherry Race") {
        goals = goals.toSorted();
      }
      return goals;
    };
    switch (metadata.type) {
      case "Custom":
        if (customType === "fixed_board") {
          return fixedBoard.trim().split("\n");
        }
        if (customUfo == null) {
          throw new Error("Pasta has errors!");
        }
        if (format === "Draft") {
          if (draft != null) {
            return ufoGenerator(
              draft.pasta,
              boardSize.rows,
              boardSize.cols,
              draft.layerCounts,
            );
          } else {
            throw new Error("draft expected to be nonnull");
          }
        }
        return getUFOPastaWithCustomSelectors(customUfo);

      case "UFO":
        if (format === "Draft") {
          if (draft != null) {
            return ufoGenerator(
              draft.pasta,
              boardSize.rows,
              boardSize.cols,
              draft.layerCounts,
            );
          } else {
            throw new Error("draft expected to be nonnull");
          }
        }
        return getUFOPastaWithCustomSelectors(metadata.pasta);
    }
  };

  const fixedBoardMissing = useMemo(() => {
    if (customType !== "fixed_board" || customUfo == null) {
      return [];
    }
    const goals = fixedBoard.trim().split("\n");
    return goals.filter((g) => findGoal(g, customUfo) == null);
  }, [customType, customUfo, fixedBoard]);

  const resetCustomDifficultyCounts = () => {
    setDifficultyCounts((prevDifficultyCounts) => {
      const newDifficultyCounts = { ...prevDifficultyCounts };
      delete newDifficultyCounts["Custom"];
      return newDifficultyCounts;
    });
  };

  if (!visible) {
    return null;
  }

  return (
    <>
      <Card.Section withBorder={true} inheritPadding={true} py="xs">
        <Stack gap={8}>
          <Text>
            <strong>Choose variant</strong>
          </Text>
          <Select
            value={variant}
            onChange={(newVariant: string | null) =>
              setVariant(newVariant as Variant)
            }
            data={SELECTOR_DATA}
            allowDeselect={false}
            searchable={true}
            clearable={false}
          />
          <Text size="sm">{metadata.info}</Text>
          {metadata.type === "Custom" && (
            <>
              <Stack gap={4}>
                <Select
                  data={[
                    { value: "ufo", label: "UFO" },
                    { value: "fixed_board", label: "Fixed Board" },
                  ]}
                  label="Custom Type"
                  value={customType}
                  onChange={(newValue) => setCustomType(newValue as CustomType)}
                />
              </Stack>
              {customType === "fixed_board" && (
                <Textarea
                  autosize
                  label="Add goals here, one per line"
                  maxRows={12}
                  minRows={2}
                  onChange={(event) => {
                    setFixedBoard(event.target.value);
                  }}
                  spellCheck={false}
                  value={fixedBoard}
                />
              )}
              {fixedBoard.trim() !== "" && fixedBoardMissing.length > 0 && (
                <Alert
                  color="yellow"
                  style={{ whiteSpace: "pre-line" }}
                  title="These goals are missing from your full pasta:"
                >
                  {fixedBoardMissing.join("\n")}
                </Alert>
              )}
              {customType === "fixed_board" &&
                fixedBoard.trim() !== "" &&
                fixedBoard.trim().split("\n").length !==
                  actualRows * actualCols * layers && (
                  <Alert
                    color="red"
                    style={{ whiteSpace: "pre-line" }}
                    title={`Error: You must provide exactly ${actualRows * actualCols * layers} goals for a fixed board`}
                  >
                    You have provided {fixedBoard.trim().split("\n").length}.
                  </Alert>
                )}
              <Textarea
                autosize
                label={
                  customType === "fixed_board"
                    ? "Optional - Add a full pasta to enable features like short text and trackers:"
                    : "Add your pasta here:"
                }
                maxRows={12}
                minRows={2}
                onChange={(event) => {
                  resetCustomDifficultyCounts();
                  setFilterInfo(DEFAULT_FILTER_INFO);
                  setCustom(event.currentTarget.value);
                }}
                spellCheck={false}
                value={custom}
                data-monospace
              />
              {customUfoErrors.length > 0 && (
                <Alert
                  color="red"
                  style={{ whiteSpace: "pre-line" }}
                  title="Error: Pasta format is incorrect"
                >
                  {customUfoErrors.join("\n")}
                </Alert>
              )}
              {customUfoWarnings.length > 0 && (
                <Alert
                  color="yellow"
                  style={{ whiteSpace: "pre-line" }}
                  title="Warning: Pasta may have mistakes"
                >
                  {customUfoWarnings.join("\n")}
                </Alert>
              )}
              <Anchor
                size="xs"
                target="_blank"
                href="https://docs.google.com/document/d/1af04BI8p1-_FtcO8iRHiyrsNlsiqSormkYEJn-4DlLk/edit?tab=t.0"
              >
                View the specification for the UFO format here.
              </Anchor>
            </>
          )}
          {metadata.type === "Custom" && customType === "fixed_board" && (
            <BoardSizeSelectors
              boardSize={boardSize}
              setBoardSize={setBoardSize}
              canHaveLayers={canHaveLayers}
            />
          )}
          <Group justify="space-between">
            {canChooseFormat && (
              <Chip.Group
                multiple={false}
                value={format}
                onChange={(newFormat: string) => setFormat(newFormat as Format)}
              >
                <Group gap={8}>
                  {FORMAT_OPTIONS.filter(
                    (f) => f !== "Layered" || layeredCounts != null,
                  ).map((f) => (
                    <Chip key={f} value={f}>
                      {f}
                    </Chip>
                  ))}
                </Group>
              </Chip.Group>
            )}
            <Group gap={8}>
              {(metadata.type === "UFO" ||
                (metadata.type === "Custom" &&
                  customType === "ufo" &&
                  customUfo != null)) &&
                metadata.hasFilters && (
                  <Button
                    variant="light"
                    size="xs"
                    onClick={() => setIsFilterModalShown(true)}
                  >
                    Filters
                  </Button>
                )}
              {metadata.type === "UFO" && (
                <Tooltip label="Copy the source in the new “UFO” format.">
                  <Button
                    variant="light"
                    size="xs"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        JSON.stringify(metadata.pasta, null, 2),
                      );
                    }}
                  >
                    Copy source
                  </Button>
                </Tooltip>
              )}
            </Group>
          </Group>
          {canChooseFormat && FORMAT_DESCRIPTIONS[format] != null && (
            <Text size="sm">{FORMAT_DESCRIPTIONS[format]}</Text>
          )}
        </Stack>
      </Card.Section>
      {(metadata.type === "UFO" ||
        (metadata.type === "Custom" &&
          customUfo != null &&
          customType === "ufo")) &&
        (format === "Custom" || format === "Draft") && (
          <Card.Section withBorder={true} inheritPadding={true} py="xs">
            <Stack gap={8}>
              {format === "Custom" && (
                <>
                  <GameChecker
                    canSort={true}
                    uncheckedGames={uncheckedGames}
                    setUncheckedGames={setUncheckedGames}
                    sort={checkerSort}
                    setSort={setCheckerSort}
                    pasta={
                      metadata.type === "Custom" ? customUfo! : metadata.pasta
                    }
                    excludedGames={
                      metadata.hasFilters ? filterInfo.excludedGames : undefined
                    }
                  />
                  <BoardSizeSelectors
                    boardSize={boardSize}
                    setBoardSize={setBoardSize}
                    canHaveLayers={canHaveLayers}
                  />
                  <UFODifficultySelectors
                    goals={
                      metadata.type === "Custom"
                        ? customUfo!.goals
                        : metadata.pasta.goals
                    }
                    uncheckedGames={uncheckedGames}
                    excludedGames={
                      metadata.hasFilters ? filterInfo.excludedGames : undefined
                    }
                    layerCounts={getCustomCounts(
                      metadata.type === "Custom" ? customUfo! : metadata.pasta,
                    )}
                    setLayerCounts={(newLayerCounts) => {
                      setDifficultyCounts({
                        ...difficultyCounts,
                        [metadata.name]: newLayerCounts,
                      });
                    }}
                    targetSum={actualRows * actualCols}
                  />
                </>
              )}
              {format === "Draft" && (
                <UFODraftCreator
                  draftCheckState={draftCheckState}
                  setDraftCheckState={setDraftCheckState}
                  numPlayers={numPlayers}
                  setNumPlayers={setNumPlayers}
                  pasta={
                    metadata.type === "Custom" ? customUfo! : metadata.pasta
                  }
                  onChangeDraft={setDraft}
                  sort={checkerSort}
                  setSort={setCheckerSort}
                  excludedGames={
                    metadata.hasFilters ? filterInfo.excludedGames : undefined
                  }
                  boardSize={boardSize}
                  setBoardSize={setBoardSize}
                  canHaveLayers={canHaveLayers}
                  layers={layers}
                />
              )}
            </Stack>
          </Card.Section>
        )}
      <Card.Section withBorder={true} inheritPadding={true} py="xs">
        <Stack gap={8}>
          <Text>
            <strong>Configure Room</strong>
          </Text>
          <TextInput
            label="Room name"
            value={roomName}
            onChange={(event) => setRoomName(event.currentTarget.value)}
          />
          <Checkbox
            checked={requirePassword}
            label="Require password"
            onChange={(event) =>
              setRequirePassword(event.currentTarget.checked)
            }
          />
          {password != null && (
            <TextInput
              label="Password"
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
            />
          )}
          <Group>
            <Checkbox
              checked={actualIsLockout}
              disabled={format === "Layered"}
              label="Lockout"
              onChange={(event) => setIsLockout(event.currentTarget.checked)}
            />
            <Tooltip
              label={
                <span>
                  Stats about public games will be visible to all users on the
                  Matches tab.
                  <br />
                  Users will still need the password to join the Bingosync room.
                </span>
              }
            >
              <div>
                <Checkbox
                  checked={isPublic}
                  label="Public"
                  onChange={(event) => setIsPublic(event.currentTarget.checked)}
                />
              </div>
            </Tooltip>
          </Group>
        </Stack>
      </Card.Section>
      <Card.Section withBorder={true} inheritPadding={true} py="xs">
        <Stack gap={8}>
          <Button
            disabled={
              isCreationInProgress ||
              roomName === "" ||
              password === "" ||
              (metadata.type === "Custom" &&
                customType === "fixed_board" &&
                fixedBoard.trim().split("\n").length !==
                  actualRows * actualCols * layers) ||
              (metadata.type === "Custom" &&
                customType === "ufo" &&
                customUfo == null) ||
              (metadata.type === "UFO" && format === "Draft" && draft == null)
            }
            onClick={async () => {
              try {
                setIsCreationInProgress(true);

                const pasta =
                  metadata.type === "Custom" ? customUfo! : metadata.pasta;

                const promises: Array<Promise<string>> = [];
                if (
                  format === "Double" &&
                  (metadata.type === "UFO" ||
                    (metadata.type === "Custom" &&
                      customUfo != null &&
                      customType === "ufo"))
                ) {
                  const common = {
                    password,
                    isPublic,
                    variant,
                    isCustom: true,
                    isDraft: false,
                    isLockout,
                    layers: 1,
                    layerRevealSeconds: 0,
                    leagueInfo: null,
                    fullPasta: metadata.type === "Custom" ? customUfo : null,
                    initialDuration,
                  };
                  const [card1, card2] = ufoDoubleGenerator(pasta);
                  promises.push(
                    createMatch({
                      ...common,
                      roomName: roomName + " — Card 1",
                      goals: card1,
                      rows: actualRows,
                      cols: actualCols,
                    }),
                  );
                  promises.push(
                    createMatch({
                      ...common,
                      roomName: roomName + " — Card 2",
                      goals: card2,
                      rows: actualRows,
                      cols: actualCols,
                    }),
                  );
                } else {
                  promises.push(
                    createMatch({
                      roomName,
                      password,
                      isPublic,
                      variant,
                      isCustom:
                        format === "Custom" &&
                        (metadata.type === "UFO" ||
                          (metadata.type === "Custom" &&
                            customUfo != null &&
                            customType === "ufo")),
                      isDraft:
                        format === "Draft" &&
                        (metadata.type === "UFO" ||
                          (metadata.type === "Custom" &&
                            customUfo != null &&
                            customType === "ufo")),
                      isLockout: actualIsLockout,
                      layers:
                        format === "Layered" ? layeredCounts!.length : layers,
                      layerRevealSeconds: boardSize.layerRevealSeconds,
                      goals: getSerializedPasta(),
                      rows: actualRows,
                      cols: actualCols,
                      fullPasta: metadata.type === "Custom" ? customUfo : null,
                      leagueInfo: null,
                      initialDuration,
                    }),
                  );
                }

                const ids = await Promise.all(promises);
                db.createdMatches.bulkAdd(ids.map((id) => ({ id })));
                setError(null);
                setCreatedIds(ids);
                setIsCreationInProgress(false);
                setCreatedPassword(password);

                if (format !== "Double") {
                  window.open(getRoomLink(ids[0], password), "_blank");
                }
              } catch (err: unknown) {
                setIsCreationInProgress(false);
                setCreatedIds([]);
                setCreatedPassword(null);
                if (err instanceof Error) {
                  setError(err);
                } else {
                  setError(new Error("unknown error!"));
                }
              }
            }}
            color="green"
          >
            Create Room
            {format === "Double" &&
            (metadata.type === "UFO" ||
              (metadata.type === "Custom" &&
                customUfo != null &&
                customType === "ufo"))
              ? "s"
              : ""}
          </Button>
          <Button
            disabled={
              (metadata.type === "Custom" &&
                customType === "ufo" &&
                customUfo == null) ||
              (metadata.type === "UFO" &&
                format === "Draft" &&
                draft == null) ||
              format === "Double"
            }
            onClick={() => {
              navigator.clipboard.writeText(getSerializedPasta().join("\n"));
            }}
          >
            Copy Goals to Clipboard
          </Button>
          {createdIds.length > 0 && (
            <Alert
              variant="light"
              color="green"
              title="Success!"
              icon={<IconCheck />}
            >
              {createdIds.length === 1 && (
                <>
                  <a
                    href={getRoomLink(createdIds[0], createdPassword)}
                    target="_blank"
                  >
                    Your new room is available at here.
                  </a>
                  <br />
                  <Link
                    prefetch={false}
                    href={`/match/${createdIds[0]}`}
                    target="_blank"
                  >
                    Your Match results can be viewed here.
                  </Link>
                </>
              )}
              {createdIds.length > 1 && (
                <>
                  Your new rooms are available here:
                  <List>
                    {createdIds.map((createdId, idx) => (
                      <List.Item key={createdId}>
                        <a href={getRoomLink(createdId, createdPassword)}>
                          <Text size="sm">Room {idx + 1}</Text>
                        </a>
                      </List.Item>
                    ))}
                  </List>
                  <br />
                  Your Match results can be viewed here:
                  <List>
                    {createdIds.map((createdId, idx) => (
                      <List.Item key={createdId}>
                        <a href={`/match/${createdId}`}>
                          <Text size="sm">Match results {idx + 1}</Text>
                        </a>
                      </List.Item>
                    ))}
                  </List>
                </>
              )}
            </Alert>
          )}
          {error != null && (
            <Alert
              variant="light"
              color="red"
              title="Failed to create bingo board"
              icon={<IconExclamationMark />}
            >
              <Stack gap={8}>
                <span>
                  You can select a different backend, then try to create the
                  match again.
                </span>
                <span>{error.message}</span>
              </Stack>
            </Alert>
          )}
        </Stack>
      </Card.Section>
      {isFilterModalShown && (
        <FiltersModal
          pasta={metadata.type === "Custom" ? customUfo! : metadata.pasta}
          onClose={() => setIsFilterModalShown(false)}
          filterInfo={filterInfo}
          setFilterInfo={setFilterInfo}
          variant={variant}
        />
      )}
    </>
  );
}
