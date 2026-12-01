import { Accordion, Button, Select, Stack, Text } from "@mantine/core";
import { useState } from "react";
import type { LayoutSummary } from "@/app/layout/fetchUserLayouts";

type Props = {
  gameId: number;
  layouts: ReadonlyArray<LayoutSummary>;
};

export default function BrowserSourceSection({ gameId, layouts }: Props) {
  const [message, setMessage] = useState<null | string>(null);
  return (
    <Accordion.Item value="browser_source">
      <Accordion.Control>Browser Source</Accordion.Control>
      <Accordion.Panel>
        <Stack>
          <Select
            label="Copy stream link"
            placeholder={
              layouts.length === 0 ? "No saved layouts" : "Choose a layout"
            }
            disabled={layouts.length === 0}
            data={layouts.map((layout) => ({
              value: String(layout.id),
              label: layout.name,
            }))}
            value={null}
            onChange={async (layoutId) => {
              const layout = layouts.find((l) => String(l.id) === layoutId);
              if (layout == null) {
                return;
              }
              try {
                await navigator.clipboard.writeText(
                  `${window.location.origin}/stream/${gameId}/${layout.id}`,
                );
                setMessage(`Copied the stream link for ${layout.name}`);
              } catch {
                setMessage("Couldn't copy the stream link");
              }
            }}
          />
          {message != null && (
            <Text size="sm" c="dimmed">
              {message}
            </Text>
          )}
          <Button component="a" href="/layout" target="_blank">
            Edit layouts
          </Button>
        </Stack>
      </Accordion.Panel>
    </Accordion.Item>
  );
}
