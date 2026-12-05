import classes from "./color.module.css";

export const COLOR_INFO = [
  {
    key: "red",
    name: "Red",
    hex: "#da4440",
    emoji: "🟥",
    gradient: "linear-gradient(#ff4944, #da4440 60%, #ce302c)",
  },
  {
    key: "blue",
    name: "Blue",
    hex: "#37a1de",
    emoji: "🟦",
    gradient: "linear-gradient(#409cff, #37a1de 60%, #088cbd)",
  },
  {
    key: "green",
    name: "Green",
    hex: "#00b500",
    emoji: "🟩",
    gradient: "linear-gradient(#31d814, #00b500 60%, #20a00a)",
  },
  {
    key: "orange",
    name: "Orange",
    hex: "#f98e1e",
    emoji: "🟧",
    gradient: "linear-gradient(#ff9c12, #f98e1e 60%, #d0800f)",
  },
  {
    key: "forestgreen",
    name: "Forest Green",
    hex: "#2B661D",
    emoji: "🟩",
    gradient: "linear-gradient(#2b661d, #16400c)",
  },
  {
    key: "purple",
    name: "Purple",
    hex: "#7a27b5",
    emoji: "🟪",
    gradient: "linear-gradient(#822dbf, #7120ab)",
  },
  {
    key: "navy",
    name: "Navy",
    hex: "#083a95",
    emoji: "🟦",
    gradient: "linear-gradient(#0d48b5, #022b75)",
  },
  {
    key: "teal",
    name: "Teal",
    hex: "#388584",
    emoji: "🟩",
    gradient: "linear-gradient(#419695, #2e7372)",
  },
  {
    key: "pink",
    name: "Pink",
    hex: "#dd7a9d",
    emoji: "🟪",
    gradient: "linear-gradient(#ed86aa, #cc6e8f)",
  },
  {
    key: "brown",
    name: "Brown",
    hex: "#8c4a1a",
    emoji: "🟫",
    gradient: "linear-gradient(#ab5c23, #6d3811)",
  },
  {
    key: "yellow",
    name: "Yellow",
    hex: "#EBC52D",
    emoji: "🟨",
    gradient: "linear-gradient(#EBC52D,#D1AF28)",
  },
  {
    key: "gray",
    name: "Gray",
    hex: "#787878",
    emoji: "⬜️",
    gradient: "linear-gradient(#787878, #575757)",
  },
  {
    key: "berry",
    name: "Berry",
    hex: "#8c0062",
    emoji: "🟥",
    gradient: "linear-gradient(#8c0062, #780053)",
  },
  {
    key: "darkred",
    name: "Dark Red",
    hex: "#990033",
    emoji: "🟥",
    gradient: "linear-gradient(#990033, #730026)",
  },
  {
    key: "crimson",
    name: "Crimson",
    hex: "#D10000",
    emoji: "🟥",
    gradient: "linear-gradient(#D10000, #BA0000)",
  },
  {
    key: "burntorange",
    name: "Burnt Orange",
    hex: "#FF3300",
    emoji: "🟧",
    gradient: "linear-gradient(#FF3300, #C72800)",
  },
  {
    key: "mint",
    name: "Mint",
    hex: "#00C786",
    emoji: "🟩",
    gradient: "linear-gradient(#00C786, #00A16C)",
  },
  {
    key: "seafoam",
    name: "Seafoam",
    hex: "#8DDCDC",
    emoji: "🟦",
    gradient: "linear-gradient(#8DDCDC, #5EADAD)",
  },
  {
    key: "lilac",
    name: "Lilac",
    hex: "#b497c4",
    emoji: "🟪",
    gradient: "linear-gradient(#b497c4, #a276ab)",
  },
  {
    key: "hotpink",
    name: "Hot Pink",
    hex: "#FF00BF",
    emoji: "🟪",
    gradient: "linear-gradient(#FF00BF, #C90095)",
  },
  {
    key: "deeppurple",
    name: "Deep Purple",
    hex: "#2D1461",
    emoji: "🟪",
    gradient: "linear-gradient(#4F00A8, #450094)",
  },
] as const;

export const COLORS: ReadonlyArray<BingosyncColor> = COLOR_INFO.map(
  (i) => i.key,
);

export type BingosyncColor = (typeof COLOR_INFO)[number]["key"];
type ColorInfo = {
  key: BingosyncColor;
  name: string;
  hex: string;
  emoji: string;
  gradient: string;
};

export const BLANK_WHITE = "#c8c8c8";
export const BLANK_SQUARE_CLASS = classes.blanksquare;

function getColorInfo(color: BingosyncColor): ColorInfo {
  return COLOR_INFO.find((c) => c.key === color)!;
}

export function getColorHex(color: BingosyncColor): string {
  return getColorInfo(color).hex;
}

export function getColorEmoji(color: BingosyncColor): string {
  return getColorInfo(color).emoji;
}

export function getColorName(color: BingosyncColor): string {
  return getColorInfo(color).name;
}

// the background-image for a square of this color
export function getColorGradient(color: BingosyncColor): string {
  return getColorInfo(color).gradient;
}
