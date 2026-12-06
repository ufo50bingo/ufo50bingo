import { useMemo } from "react";
import { Counts, UFODifficulties } from "../generator/ufoGenerator";
import DifficultySelectors from "./DifficultySelectors";

type Props = {
  goals: UFODifficulties;
  uncheckedGames: Set<string>;
  layerCounts: ReadonlyArray<Counts>;
  setLayerCounts: (newLayerCounts: ReadonlyArray<Counts>) => unknown;
  excludedGames?: ReadonlySet<string>;
  targetSum: number;
};

export default function UFODifficultySelectors({
  goals,
  uncheckedGames,
  layerCounts,
  setLayerCounts,
  excludedGames,
  targetSum,
}: Props) {
  const availableCounts = useMemo(() => {
    const available: { [key: string]: number } = {};
    Object.keys(goals).forEach((difficulty) => {
      available[difficulty] = Object.keys(goals[difficulty]).reduce(
        (acc, game) =>
          !uncheckedGames.has(game) &&
          (excludedGames == null || !excludedGames.has(game))
            ? acc + goals[difficulty][game].length
            : acc,
        0,
      );
    });
    return available;
  }, [excludedGames, goals, uncheckedGames]);
  return (
    <DifficultySelectors
      availableCounts={availableCounts}
      layerCounts={layerCounts}
      setLayerCounts={setLayerCounts}
      targetSum={targetSum}
    />
  );
}
