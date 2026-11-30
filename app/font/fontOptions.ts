import { GOOGLE_FONT_KEYS, GoogleFont } from "./googleFonts";

// kept apart from useFont so that server code can import them

export const FONT_OPTIONS = ["default", "ufo50"] as const;
export type Font = (typeof FONT_OPTIONS)[number];

export type LayoutFont = Font | GoogleFont;
export const LAYOUT_FONT_OPTIONS: ReadonlyArray<LayoutFont> = [
  ...FONT_OPTIONS,
  ...GOOGLE_FONT_KEYS,
];
