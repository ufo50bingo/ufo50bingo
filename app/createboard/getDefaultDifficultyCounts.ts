import { Counts, UFOPasta } from "../generator/ufoGenerator";
import scaleCounts from "./scaleCounts";

export default function getDefaultDifficultyCounts(
  pasta: UFOPasta,
  rows: number,
  cols: number,
): Counts {
  if (rows === 5 && cols === 5) {
    return pasta.category_counts;
  }
  const foundConfig = pasta.other_category_counts?.find(
    (config) => config.rows === rows && config.cols === cols,
  );
  if (foundConfig != null) {
    return foundConfig.category_counts;
  }
  return scaleCounts(pasta.category_counts, rows * cols);
}
