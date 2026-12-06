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

// The Layered format only cares about 5x5 difficulty counts
// 1. If there is a 5-layer count, use it
// 2. If there is any other layer count, use it
// 3. If the normal difficulty counts can be repeated 3+ times, repeat
//    (but stop at 5 layers)
// 4. Otherwise, return null
export function getLayeredFormatCounts(
  pasta: UFOPasta,
): null | ReadonlyArray<Counts> {
  const options = (pasta.other_category_counts ?? [])
    .filter((config) => config.rows === 5 && config.cols === 5)
    .map((config) => getLayers(config.category_counts))
    .filter((counts) => counts.length > 1);
  const option = options.find((counts) => counts.length === 5) ?? options[0];
  if (option != null) {
    return option;
  }
  const layers = Math.min(
    5,
    ...Object.entries(pasta.category_counts)
      .filter(([, count]) => count > 0)
      .map(([difficulty, count]) =>
        Math.floor(
          Object.values(pasta.goals[difficulty] ?? {}).flat().length / count,
        ),
      ),
  );
  return layers >= 3 ? Array(layers).fill(pasta.category_counts) : null;
}

export function getLayers(
  counts: Counts | ReadonlyArray<Counts>,
): ReadonlyArray<Counts> {
  return Array.isArray(counts)
    ? (counts as ReadonlyArray<Counts>)
    : [counts as Counts];
}
