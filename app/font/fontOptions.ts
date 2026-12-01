import { GOOGLE_FONT_KEYS, GoogleFont } from "./googleFonts";

// kept apart from useFont so that server code can import them

export const FONT_OPTIONS = ["default", "ufo50"] as const;
export type Font = (typeof FONT_OPTIONS)[number];

export const LAYOUT_ONLY_FONT_OPTIONS = ["necrodancer"] as const;
type LayoutOnlyFont = (typeof LAYOUT_ONLY_FONT_OPTIONS)[number];

export type LayoutFont = Font | LayoutOnlyFont | GoogleFont;
export const LAYOUT_FONT_OPTIONS: ReadonlyArray<LayoutFont> = [
  ...FONT_OPTIONS,
  ...LAYOUT_ONLY_FONT_OPTIONS,
  ...GOOGLE_FONT_KEYS,
];
