"use client";

import { Button, Group, Modal, Stack, Text, TextInput } from "@mantine/core";
import { useState } from "react";

type Props = {
  name: string;
  onClone: (name: string) => Promise<void>;
};

export default function CloneLayoutButton({ name, onClone }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [cloneName, setCloneName] = useState("");
  const [isCloning, setIsCloning] = useState(false);
  const [error, setError] = useState<null | string>(null);

  const handleClone = async () => {
    setIsCloning(true);
    setError(null);
    try {
      await onClone(cloneName.trim());
    } catch {
      setError("Couldn't clone the layout. Make sure you're signed in.");
      setIsCloning(false);
    }
  };

  return (
    <>
      <Button
        size="xs"
        variant="default"
        onClick={() => {
          setCloneName(`${name} (copy)`);
          setError(null);
          setIsOpen(true);
        }}
      >
        Clone
      </Button>
      <Modal
        centered={true}
        opened={isOpen}
        onClose={() => setIsOpen(false)}
        title="Clone layout"
      >
        <Stack>
          <TextInput
            label="Name"
            value={cloneName}
            onChange={(event) => setCloneName(event.currentTarget.value)}
            data-autofocus={true}
          />
          {error != null && (
            <Text c="red" size="sm">
              {error}
            </Text>
          )}
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={isCloning}
              disabled={cloneName.trim() === ""}
              onClick={() => void handleClone()}
            >
              Clone
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
