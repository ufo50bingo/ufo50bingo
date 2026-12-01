"use client";

import {
  Anchor,
  Button,
  Checkbox,
  Container,
  Group,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import Link from "next/link";
import { useState } from "react";
import BoardSizeSelectors from "../createboard/BoardSizeSelectors";
import type { BoardSize } from "../createboard/NonLeagueMatch";
import type { StreamLayout } from "../stream/draftStreamLayout";
import {
  createNewLayout,
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_CANVAS_WIDTH,
} from "./defaultLayout";
import { CanvasSizeInput } from "./LayoutSidebar";
import type { LayoutSummary } from "./fetchUserLayouts";
import LayoutEditorClient from "./LayoutEditorClient";

type Props = {
  layouts: ReadonlyArray<LayoutSummary>;
};

export default function NewLayout({ layouts }: Props) {
  const [layout, setLayout] = useState<null | StreamLayout>(null);
  const [name, setName] = useState("Untitled layout");
  const [canvasWidth, setCanvasWidth] = useState(DEFAULT_CANVAS_WIDTH);
  const [canvasHeight, setCanvasHeight] = useState(DEFAULT_CANVAS_HEIGHT);
  const [boardSize, setBoardSize] = useState<BoardSize>({
    rows: 5,
    cols: 5,
    lockSquare: true,
  });
  const [hasGenerals, setHasGenerals] = useState(true);
  const [hasRecentGames, setHasRecentGames] = useState(true);

  if (layout != null) {
    return (
      <LayoutEditorClient initialLayout={layout} initialPreviewGame={null} />
    );
  }
  return (
    <Container size="sm" py="xl">
      <Stack>
        <Title order={2}>Your layouts</Title>
        {layouts.length === 0 ? (
          <Text c="dimmed">You don't have any saved layouts.</Text>
        ) : (
          <Stack gap="xs">
            {layouts.map((savedLayout) => (
              <Anchor
                key={savedLayout.id}
                component={Link}
                href={`/layout/${savedLayout.id}`}
              >
                {savedLayout.name}
              </Anchor>
            ))}
          </Stack>
        )}
        <Title order={2}>New layout</Title>
        <TextInput
          label="Layout name"
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <Group grow gap="xs">
          <CanvasSizeInput
            label="Canvas width"
            value={canvasWidth}
            onChange={setCanvasWidth}
          />
          <CanvasSizeInput
            label="Canvas height"
            value={canvasHeight}
            onChange={setCanvasHeight}
          />
        </Group>
        <BoardSizeSelectors boardSize={boardSize} setBoardSize={setBoardSize} />
        <Checkbox
          label="Include general icons"
          checked={hasGenerals}
          onChange={(event) => setHasGenerals(event.currentTarget.checked)}
        />
        <Checkbox
          label="Include recent games"
          checked={hasRecentGames}
          onChange={(event) => setHasRecentGames(event.currentTarget.checked)}
        />
        <Button
          disabled={name.trim() === ""}
          onClick={() =>
            setLayout(
              createNewLayout({
                name: name.trim(),
                canvasWidth,
                canvasHeight,
                rows: boardSize.rows,
                cols: boardSize.cols,
                hasGenerals,
                hasRecentGames,
              }),
            )
          }
        >
          Create layout
        </Button>
      </Stack>
    </Container>
  );
}
