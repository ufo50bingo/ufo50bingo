import { GAME_NAMES, ProperGame } from "@/app/goals";
import { BoardStateParams } from "@/app/match/[id]/BoardState";
import { Text, Tooltip } from "@mantine/core";
import React from "react";

type Props = {
  game: string;
  description: null | string;
  goals: null | ReadonlyArray<[string, number]>;
  canShowTooltip: boolean;
  boardStateParams: BoardStateParams;
};

export default function GameInfo({
  game,
  description,
  goals,
  canShowTooltip,
  boardStateParams,
}: Props) {
  const name =
    GAME_NAMES[game as ProperGame] != null
      ? GAME_NAMES[game as ProperGame]
      : game;
  const goalsPerLayer = boardStateParams.rows * boardStateParams.cols;
  const gameName =
    goals != null && canShowTooltip ? (
      <Tooltip
        label={goals.map((g, index) => {
          const squareIndexInLayer = g[1] % goalsPerLayer;
          const coordinates = `[${Math.floor(squareIndexInLayer / boardStateParams.cols) + 1},${(squareIndexInLayer % boardStateParams.cols) + 1}]`;
          return index === 0 ? (
            <React.Fragment key={g[0]}>
              {g[0]} {coordinates}
            </React.Fragment>
          ) : (
            <React.Fragment key={g[0]}>
              <br />
              {g[0]} {coordinates}
            </React.Fragment>
          );
        })}
      >
        <u>
          <strong>{name}</strong>
        </u>
      </Tooltip>
    ) : (
      name
    );
  const descriptionText = description != null ? ` (${description})` : "";
  return (
    <Text size="sm">
      {gameName}
      {descriptionText}
    </Text>
  );
}
