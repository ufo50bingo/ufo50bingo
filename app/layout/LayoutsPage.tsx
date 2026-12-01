"use client";

import {
  Anchor,
  Button,
  Container,
  Modal,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import Link from "next/link";
import { useState } from "react";
import type { StreamLayout } from "../stream/draftStreamLayout";
import type { LayoutSummary } from "./fetchUserLayouts";
import LayoutEditorClient from "./LayoutEditorClient";
import NewLayoutForm from "./NewLayoutForm";

type Props = {
  layouts: ReadonlyArray<LayoutSummary>;
};

export default function LayoutsPage({ layouts }: Props) {
  const [newLayout, setNewLayout] = useState<null | StreamLayout>(null);
  const [isCreating, setIsCreating] = useState(false);

  if (newLayout != null) {
    return (
      <LayoutEditorClient initialLayout={newLayout} initialPreviewGame={null} />
    );
  }
  return (
    <Container size="sm" py="xl">
      <Stack>
        <Title order={2}>Your layouts</Title>
        <Button onClick={() => setIsCreating(true)}>Create new layout</Button>
        {layouts.length === 0 ? (
          <Text c="dimmed">You don't have any saved layouts.</Text>
        ) : (
          <Stack gap="xs">
            {layouts.map((layout) => (
              <Anchor
                key={layout.id}
                component={Link}
                href={`/layout/${layout.id}`}
              >
                {layout.name}
              </Anchor>
            ))}
          </Stack>
        )}
      </Stack>
      <Modal
        opened={isCreating}
        onClose={() => setIsCreating(false)}
        title="New layout"
        size="lg"
      >
        <NewLayoutForm onCreate={setNewLayout} />
      </Modal>
    </Container>
  );
}
