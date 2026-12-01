"use client";

import {
  Anchor,
  Button,
  Container,
  Group,
  Modal,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { StreamLayout } from "../stream/draftStreamLayout";
import deleteLayout from "./deleteLayout";
import type { LayoutSummary } from "./fetchUserLayouts";
import LayoutEditorClient from "./LayoutEditorClient";
import NewLayoutForm from "./NewLayoutForm";

type Props = {
  layouts: ReadonlyArray<LayoutSummary>;
};

export default function LayoutsPage({ layouts }: Props) {
  const [newLayout, setNewLayout] = useState<null | StreamLayout>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [layoutToDelete, setLayoutToDelete] = useState<null | LayoutSummary>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<null | string>(null);
  const router = useRouter();

  const handleDelete = async (layout: LayoutSummary) => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteLayout(layout.id);
      router.refresh();
    } catch {
      setDeleteError(`Couldn't delete "${layout.name}"`);
    } finally {
      setIsDeleting(false);
      setLayoutToDelete(null);
    }
  };

  if (newLayout != null) {
    return (
      <LayoutEditorClient
        initialLayout={newLayout}
        initialPreviewGame={null}
        isReadOnly={false}
      />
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
              <Group key={layout.id} justify="space-between" wrap="nowrap">
                <Anchor component={Link} href={`/layout/${layout.id}`}>
                  {layout.name}
                </Anchor>
                <Button
                  size="xs"
                  color="red"
                  variant="subtle"
                  onClick={() => setLayoutToDelete(layout)}
                >
                  Delete
                </Button>
              </Group>
            ))}
          </Stack>
        )}
        {deleteError != null && (
          <Text c="red" size="sm">
            {deleteError}
          </Text>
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
      {layoutToDelete != null && (
        <Modal
          centered={true}
          onClose={() => setLayoutToDelete(null)}
          opened={true}
          title="Confirm Deletion"
        >
          Are you sure you want to delete this layout?
          <br />
          <strong>{layoutToDelete.name}</strong>
          <br />
          Deletion is not reversible.
          <Group mt="lg" justify="flex-end">
            <Button onClick={() => setLayoutToDelete(null)}>Cancel</Button>
            <Button
              loading={isDeleting}
              onClick={() => void handleDelete(layoutToDelete)}
              color="red"
            >
              Delete
            </Button>
          </Group>
        </Modal>
      )}
    </Container>
  );
}
