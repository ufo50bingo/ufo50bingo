import { SEASON } from "../matches/season";
import { displayWeek, WEEK } from "../matches/week";

const REGULAR_SEASON_END = 1801490400;
const SEC_IN_WEEK = 7 * 24 * 60 * 60;

type WeekData = { key: WEEK; end: null | number };

export const LEAGUE_WEEKS: ReadonlyArray<WeekData> = [
  {
    key: WEEK.REGULAR_SEASON,
    end: REGULAR_SEASON_END,
  },
  {
    key: WEEK.QUARTERFINALS,
    end: REGULAR_SEASON_END + SEC_IN_WEEK,
  },
  {
    key: WEEK.SEMIFINALS,
    end: REGULAR_SEASON_END + 2 * SEC_IN_WEEK,
  },
  {
    key: WEEK.CHAMPIONSHIP,
    end: REGULAR_SEASON_END + 3 * SEC_IN_WEEK,
  },
  {
    key: WEEK.THIRD_PLACE,
    end: null,
  },
];

export const WEEK_DATA = LEAGUE_WEEKS.map((w) => ({
  value: String(w.key),
  label: displayWeek(w.key),
}));

export function getCurrentWeek(): WEEK {
  const nextWeek = LEAGUE_WEEKS.find(
    (data) => data.end != null && data.end * 1000 > Date.now(),
  )?.key;
  if (nextWeek != null) {
    return nextWeek;
  }
  return LEAGUE_WEEKS[LEAGUE_WEEKS.length - 1].key;
}

export const LEAGUE_SEASON: null | SEASON = SEASON.SPICY_SEASON_2;
