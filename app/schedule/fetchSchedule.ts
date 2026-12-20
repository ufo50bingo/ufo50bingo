import { google } from "googleapis";
import { DateTime } from "luxon";

// export const LEAGUE_SHEET_ID = "1Vt8MZdfhG30km1kq04wChGYgJHCo3o-tXxkHpBUoZiw";
// const UNDERGROUND_SHEET_ID = "170o3g2g9144Bel6StX64BOyZET2mXZyAnYFpv6jSb9E";
const OFFSEASON_SHEET_ID = "1FuvQLFIM38sZKXF4hnMtLWjWBo1jOokM659N-BRu2uk";
const SPICY_SHEET_ID = "17G-AkryRWLlikXTm5WJZfp8IKkAtbElpkmMptIp_A6c";
// Copy of the official sheet to help with debugging
// const LEAGUE_SHEET_ID = "1NdF25XWmISftQzATmOjSTLz-nE0dhwLIjbllgxDDTMk";

type SheetConfig = {
  sheetID: string;
  // if longer than 1, joined with " vs "
  nameColumns: ReadonlyArray<string>;
  tier: null | { column: string; prefix: string };
  timeColumn: string;
  dateColumn: string;
  streamerColumn: string;
};

const SHEETS: ReadonlyArray<SheetConfig> = [
  {
    sheetID: OFFSEASON_SHEET_ID,
    nameColumns: ["A"],
    tier: null,
    timeColumn: "B",
    dateColumn: "C",
    streamerColumn: "D",
  },
  {
    sheetID: SPICY_SHEET_ID,
    nameColumns: ["C", "D"],
    timeColumn: "E",
    dateColumn: "F",
    streamerColumn: "G",
    tier: null,
  },
];

export type ScheduledMatch = {
  name: string;
  tier: null | string;
  time: number;
  streamer: null | string;
  streamLink: null | string;
};

const MANUAL_MATCHES: ReadonlyArray<ScheduledMatch> = [
  {
    name: "Random Name vs morraconda",
    tier: "Blind Beginner Bingo",
    time: 1760817600,
    streamer: "Matt",
    streamLink: "https://www.twitch.tv/kg28_/",
  },
  {
    name: "Random Name vs morraconda",
    tier: "Blind Beginner Bingo... 2!",
    time: 1761341400,
    streamer: "Nixill",
    streamLink: "https://twitch.tv/nixillshadowfox",
  },
];

async function fetchScheduleForSheet({
  sheetID,
  nameColumns,
  tier: tierConfig,
  timeColumn,
  dateColumn,
  streamerColumn,
}: SheetConfig): Promise<null | ReadonlyArray<ScheduledMatch>> {
  const lastColumn = [
    ...nameColumns,
    timeColumn,
    dateColumn,
    streamerColumn,
    ...(tierConfig == null ? [] : [tierConfig.column]),
  ].reduce((a, b) => (b > a ? b : a));
  const auth = new google.auth.JWT({
    email: process.env.GSHEETS_ACCOUNT_EMAIL,
    key: process.env.GSHEETS_ACCOUNT_PRIVATE_KEY,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  const sheet = google.sheets("v4");

  const [matchesResult, streamersResult] = await Promise.all([
    sheet.spreadsheets.values.get(
      {
        spreadsheetId: sheetID,
        range: `Matches!A1:${lastColumn}400`,
        auth,
        fields: "values",
      },
      {
        fetchImplementation,
      },
    ),
    sheet.spreadsheets.values.get(
      {
        spreadsheetId: sheetID,
        range: `Casters!B5:D100`,
        auth,
        fields: "values",
      },
      { fetchImplementation },
    ),
  ]);

  const streamerToLink: { [streamer: string]: string } = {};
  streamersResult.data.values?.forEach((streamerRow) => {
    const streamer: string | null = streamerRow[0];
    const link: string | null = streamerRow[2];
    if (streamer != null && link != null) {
      if (!link.startsWith("https://")) {
      }
      streamerToLink[streamer] =
        link.startsWith("https://") || link.startsWith("http://")
          ? link
          : "https://" + link;
    }
  });

  const currentTime = Math.round(Date.now() / 1000);
  // we want to show 8 days prior in the viewer's timezone
  // we don't know what the timezone is, so include 9 days
  const cutoff = currentTime - 9 * 24 * 60 * 60;
  const scheduled: null | undefined | ReadonlyArray<ScheduledMatch> =
    matchesResult.data.values
      ?.map((row) => {
        const cell = (column: string): undefined | string =>
          row[column.charCodeAt(0) - "A".charCodeAt(0)];
        const time = cell(timeColumn);
        const date = cell(dateColumn);
        if (date == null || time == null) {
          return null;
        }

        const streamer = cell(streamerColumn);
        const name = nameColumns.map((column) => cell(column)).join(" vs ");
        const tier =
          tierConfig == null
            ? null
            : tierConfig.prefix + cell(tierConfig.column);
        const dt = DateTime.fromFormat(date + " " + time, "M/d/yyyy h:mm a", {
          zone: "America/New_York",
        });
        if (!dt.isValid) {
          return null;
        }
        if (dt.toSeconds() < cutoff) {
          return null;
        }
        return {
          name,
          tier,
          time: dt.toSeconds(),
          streamer: streamer ?? null,
          streamLink:
            streamer == null ? null : (streamerToLink[streamer] ?? null),
        };
      })
      .filter((match) => match != null);
  return scheduled ?? null;
}

export async function fetchSchedule(): Promise<null | ReadonlyArray<ScheduledMatch>> {
  const allSchedules = await Promise.all(
    SHEETS.map((sheet) => fetchScheduleForSheet(sheet)),
  );
  const final = allSchedules
    .map((schedule) => schedule ?? [])
    .flat()
    .concat(MANUAL_MATCHES);
  final.sort((a, b) => a.time - b.time);
  return final;
}

function fetchImplementation(
  input: string | URL | globalThis.Request,
  init?: RequestInit,
) {
  return fetch(input, {
    ...init,
    next: { revalidate: 3600 },
  });
}
