export const enum SEASON {
  SEASON_1 = 1,
  SEASON_2 = 2,
  SEASON_3 = 3,
  SEASON_4 = 4,
  SPICY_SEASON_1 = 101,
  SPICY_SEASON_2 = 102,
}

export function displaySeason(season: SEASON): string {
  switch (season) {
    case SEASON.SEASON_1:
      return "Season 1";
    case SEASON.SEASON_2:
      return "Season 2";
    case SEASON.SEASON_3:
      return "Season 3";
    case SEASON.SEASON_4:
      return "Season 4";
    case SEASON.SPICY_SEASON_1:
      return "Spicy Season 1";
    case SEASON.SPICY_SEASON_2:
      return "Spicy Season 2";
    default:
      season satisfies never;
      return "Unknown";
  }
}

export const ALL_SEASONS = [
  SEASON.SEASON_1,
  SEASON.SEASON_2,
  SEASON.SEASON_3,
  SEASON.SEASON_4,
  SEASON.SPICY_SEASON_1,
  // TODO: Add spicy season 2
];
