import type { CSSProperties } from "react";

export function parseBackgroundImageUrl(text: string): null | string {
  const trimmed = text.trim();
  if (!URL.canParse(trimmed)) {
    return null;
  }
  const url = new URL(trimmed);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return null;
  }
  return url.href;
}

export function getBackgroundImageStyle(url: string): CSSProperties {
  return {
    backgroundImage: `url("${url}")`,
    backgroundSize: "100% 100%",
    backgroundRepeat: "no-repeat",
  };
}
