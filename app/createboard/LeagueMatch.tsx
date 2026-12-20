"use client";

type SpicyTeam = {
  name: string;
  color: BingosyncColor;
  playerIds: [number, number];
  playerNames: string;
};

const SPICY_TEAMS: ReadonlyArray<SpicyTeam> = [
  {
    name: "Chomp Chomp Pop",
    color: "darkred",
    playerIds: [2, 87],
    playerNames: "Matt/Red",
  },
  {
    name: "sky temple",
    color: "blue",
    playerIds: [96, 74],
    playerNames: "sky/temple (morra)",
  },
  {
    name: "Lizard Wizard",
    color: "berry",
    playerIds: [61, 117],
    playerNames: "Karma/WinnerBit",
  },
  {
    name: "The Day Job Duo",
    color: "seafoam",
    playerIds: [62, 110],
    playerNames: "Keeny/Tutes",
  },
  {
    name: "Party Poppers",
    color: "orange",
    playerIds: [20, 112],
    playerNames: "Cosmoing/Uncle Slam",
  },
  {
    name: "#GoShots",
    color: "forestgreen",
    playerIds: [46, 93],
    playerNames: "Nia/samtwo",
  },
  {
    name: "7 Violentt Geese",
    color: "mint",
    playerIds: [28, 83],
    playerNames: "Goose/Violett",
  },
  {
    name: "Caramel Crumpets",
    color: "yellow",
    playerIds: [16, 121],
    playerNames: "Cannaboy/Sunshine",
  },
  {
    name: "Spooty Was Busy",
    color: "green",
    playerIds: [52, 109],
    playerNames: "Hewhoamareismyself/Tufwfo",
  },
  {
    name: "nHo (New Hold Order)",
    color: "gray",
    playerIds: [72, 85],
    playerNames: "The Nitroutsider (nitro)/Polk Hogan (presjpolk)",
  },
  {
    name: "Carp Surprise",
    color: "pink",
    playerIds: [119, 92],
    playerNames: "zachary/samantha",
  },
  {
    name: "Springtime Swarm",
    color: "red",
    playerIds: [113, 27],
    playerNames: "Val/April",
  },
  {
    name: "AC/BC",
    color: "burntorange",
    playerIds: [36, 80],
    playerNames: "Bea/Pigeonpat",
  },
  {
    name: "WPGA (Women's Pingolf Association)",
    color: "lilac",
    playerIds: [95, 91],
    playerNames: "ScoutPilgrim/Sabera",
  },
  {
    name: "Courts of Hannahda",
    color: "deeppurple",
    playerIds: [42, 76],
    playerNames: "Court/Boards of Hannahda",
  },
  {
    name: "Big D",
    color: "crimson",
    playerIds: [34, 22],
    playerNames: "Eman/Ddg",
  },
  {
    name: "Hewhoamareismyself Was Busy",
    color: "teal",
    playerIds: [102, 7],
    playerNames: "Aranq/Spooty",
  },
  {
    name: "Tactical Onion",
    color: "hotpink",
    playerIds: [39, 47],
    playerNames: "Flesh/Gr",
  },
];

const TEAM_DATA = SPICY_TEAMS.map((t) => ({
  value: t.name,
  label: `${t.name} (${t.playerNames})`,
}));

import { useState } from "react";
import { IconCheck, IconExclamationMark } from "@tabler/icons-react";
import { Alert, Button, Card, Select, Stack, TextInput } from "@mantine/core";
import createMatch, { InitialMember } from "./createMatch";
import { db } from "../db";
import { getCurrentWeek, LEAGUE_SEASON, WEEK_DATA } from "./leagueConstants";
import Link from "next/link";
import ufoGenerator from "../generator/ufoGenerator";
import { getRoomLink } from "../roomApi";
import { BingosyncColor } from "../color";
import generatePassword from "./generatePassword";
import { WEEK } from "../matches/week";
import { SPICY_UFO } from "../pastas/spicyUfo";
import getDefaultDifficultyCounts from "./getDefaultDifficultyCounts";

type Props = {
  visible: boolean;
};

export default function LeagueMatch({ visible }: Props) {
  const [team1, setTeam1] = useState(SPICY_TEAMS[0].name);
  const [team2, setTeam2] = useState(SPICY_TEAMS[1].name);
  const [week, setWeek] = useState(() => getCurrentWeek());
  const [password, setPassword] = useState(() => generatePassword());
  const [isCreationInProgress, setIsCreationInProgress] = useState(false);
  const [url, setUrl] = useState("");
  const [id, setId] = useState<null | string>(null);
  const [error, setError] = useState<Error | null>(null);

  if (!visible) {
    return null;
  }

  return (
    <Card.Section withBorder={true} inheritPadding={true} py="xs">
      <Stack gap={8}>
        <Select
          label="Week"
          data={WEEK_DATA}
          value={String(week)}
          onChange={(weekStr: string | null) => {
            if (weekStr == null) {
              return;
            }
            setWeek(Number(weekStr) as WEEK);
          }}
        />
        <Select
          spellCheck={false}
          searchable={true}
          data={TEAM_DATA}
          label="First team"
          value={team1}
          onChange={(newTeam: null | string) => {
            if (newTeam == null) {
              return;
            }
            setTeam1(newTeam);
          }}
        />
        <Select
          spellCheck={false}
          searchable={true}
          data={TEAM_DATA}
          label="Second team"
          value={team2}
          onChange={(newTeam: null | string) => {
            if (newTeam == null) {
              return;
            }
            setTeam2(newTeam);
          }}
        />
        <TextInput
          spellCheck={false}
          label="Password"
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
        />
        <Button
          mt="md"
          disabled={isCreationInProgress || team1 === team2 || password === ""}
          onClick={async () => {
            try {
              const t1 = SPICY_TEAMS.find((t) => t.name === team1);
              const t2 = SPICY_TEAMS.find((t) => t.name === team2);
              if (
                isCreationInProgress ||
                team1 === team2 ||
                password === "" ||
                LEAGUE_SEASON == null ||
                t1 == null ||
                t2 == null
              ) {
                throw new Error(
                  "Teams cannot be identical and password must be provided.",
                );
              }
              setIsCreationInProgress(true);
              const countsFor6x6 = getDefaultDifficultyCounts(SPICY_UFO, 6, 6);
              const t1Members: Array<InitialMember> = t1.playerIds.map(
                (id) => ({
                  userId: id,
                  color: t1.color,
                }),
              );
              const t2Members: Array<InitialMember> = t2.playerIds.map(
                (id) => ({
                  userId: id,
                  color: t2.color,
                }),
              );
              const id = await createMatch({
                roomName: `${team1} vs ${team2}`,
                password,
                isPublic: true,
                variant: "Standard",
                isCustom: false,
                isDraft: false,
                isLockout: true,
                goals: ufoGenerator(SPICY_UFO, 6, 6, [countsFor6x6]),
                leagueInfo: {
                  season: LEAGUE_SEASON,
                  p1Id: null,
                  p2Id: null,
                  week,
                  tier: null,
                  gameNumber: null,
                },
                fullPasta: null,
                rows: 6,
                cols: 6,
                layers: 1,
                layerRevealSeconds: 10,
                initialDuration: -180,
                initialMembers: t1Members.concat(t2Members),
              });
              const url = getRoomLink(id, password);
              db.createdMatches.add({ id });
              setError(null);
              setUrl(url);
              setId(id);
              setIsCreationInProgress(false);
              window.open(url, "_blank");
            } catch (err: unknown) {
              setIsCreationInProgress(false);
              setUrl("");
              setId(null);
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
        </Button>
        {url !== "" && (
          <Alert
            variant="light"
            color="green"
            title="Success!"
            icon={<IconCheck />}
          >
            <a href={url} target="_blank">
              Your new room is available here.
            </a>
            <br />
            <Link prefetch={false} href={`/match/${id}`} target="_blank">
              Your Match results can be viewed here.
            </Link>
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
              <span>{error.message}</span>
            </Stack>
          </Alert>
        )}
      </Stack>
    </Card.Section>
  );
}
