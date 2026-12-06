import { Counts, UFOPasta } from "../generator/ufoGenerator";
import scaleCounts from "./scaleCounts";

export default function getDefaultDifficultyCounts(
  pasta: UFOPasta,
  rows: number,
  cols: number,
): Counts {
  return getDefaultLayerCounts(pasta, rows, cols, 1)[0];
}

// other_category_counts lists out all the presets for difficulty counts
// rules for determining layer counts:
// 1. If there is an other_category_counts with the right board size
//    and right number of layers, use it
// 2. If there is an other_category_counts with the right board size
//    and more layers, use the appropriate beginning slice
// 3. Otherwise, use whatever has the right board size and the most layers
export function getDefaultLayerCounts(
  pasta: UFOPasta,
  rows: number,
  cols: number,
  layers: number,
): ReadonlyArray<Counts> {
  const options = [
    ...(rows === 5 && cols === 5 ? [[pasta.category_counts]] : []),
    ...(pasta.other_category_counts ?? [])
      .filter((config) => config.rows === rows && config.cols === cols)
      .map((config) => getLayers(config.category_counts)),
  ];
  if (options.length === 0) {
    return Array(layers).fill(scaleCounts(pasta.category_counts, rows * cols));
  }
  const counts =
    options.find((option) => option.length === layers) ??
    options
      .filter((option) => option.length > layers)
      .sort((a, b) => a.length - b.length)[0] ??
    options.reduce((a, b) => (b.length > a.length ? b : a));
  return Array.from(
    { length: layers },
    (_, layer) => counts[Math.min(layer, counts.length - 1)],
  );
}

// look for any option in the pasta with 5 rows and 5 cols and layers.
// prefer 5 layers if available, otherwise just pick whatever
// if nothing is available, just repeat the standard counts 5 times
export function getLayeredFormatCounts(pasta: UFOPasta): ReadonlyArray<Counts> {
  const options = (pasta.other_category_counts ?? [])
    .filter((config) => config.rows === 5 && config.cols === 5)
    .map((config) => getLayers(config.category_counts))
    .filter((counts) => counts.length > 1);
  return (
    options.find((counts) => counts.length === 5) ??
    options[0] ??
    Array(5).fill(pasta.category_counts)
  );
}

export function getLayers(
  counts: Counts | ReadonlyArray<Counts>,
): ReadonlyArray<Counts> {
  return Array.isArray(counts)
    ? (counts as ReadonlyArray<Counts>)
    : [counts as Counts];
}
