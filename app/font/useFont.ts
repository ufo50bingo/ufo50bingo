import useLocalEnum from "../localStorage/useLocalEnum";
import { FONT_OPTIONS } from "./fontOptions";
import type { Font } from "./fontOptions";

export type { Font, LayoutFont } from "./fontOptions";

export default function useFont(): [Font, (newValue: Font) => void] {
  return useLocalEnum({
    key: "font",
    options: FONT_OPTIONS,
    defaultValue: "default",
  });
}
