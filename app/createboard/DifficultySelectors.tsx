import { Alert, Group, NumberInput, Stack, Text } from "@mantine/core";
import { Counts } from "../generator/ufoGenerator";
import { DIFFICULTY_NAMES } from "../goals";

const NAMES: { [difficulty: string]: string } = DIFFICULTY_NAMES;

type Props = {
  layerCounts: ReadonlyArray<Counts>;
  setLayerCounts: (newLayerCounts: ReadonlyArray<Counts>) => unknown;
  availableCounts: Counts;
  targetSum: number;
};

export default function DifficultySelectors({
  layerCounts,
  setLayerCounts,
  availableCounts,
  targetSum,
}: Props) {
  const difficulties = Object.keys(layerCounts[0]);
  const getTotalCount = (difficulty: string) =>
    layerCounts.reduce((acc, counts) => acc + (counts[difficulty] ?? 0), 0);
  const hasWrongSum = layerCounts.some(
    (counts) =>
      Object.keys(counts).reduce((acc, key) => acc + counts[key], 0) !==
      targetSum,
  );
  const hasEnoughGoals = difficulties.every(
    (key) => (availableCounts[key] ?? 0) >= getTotalCount(key),
  );
  return (
    <Stack>
      <Text>
        <strong>Choose difficulty distribution</strong>
      </Text>
      {layerCounts.map((counts, layer) => (
        <Group key={layer} wrap="nowrap">
          {difficulties.map((difficulty) => (
            <NumberInput
              key={difficulty}
              label={
                layer === 0 ? (NAMES[difficulty] ?? difficulty) : undefined
              }
              description={
                layer === 0
                  ? `${availableCounts[difficulty] ?? 0} available`
                  : undefined
              }
              clampBehavior="strict"
              min={0}
              value={counts[difficulty]}
              onChange={(newCount) => {
                if (typeof newCount === "number") {
                  setLayerCounts(
                    layerCounts.with(layer, {
                      ...counts,
                      [difficulty]: newCount,
                    }),
                  );
                }
              }}
            />
          ))}
        </Group>
      ))}
      {hasWrongSum && (
        <Alert
          variant="light"
          color="red"
          title={`Error: Difficulty counts must sum to ${targetSum}`}
        />
      )}
      {!hasEnoughGoals && (
        <Alert
          variant="light"
          color="red"
          title="Error: One of your difficulties has a higher count than the number of available goals"
        />
      )}
    </Stack>
  );
}
