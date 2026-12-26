import { Accordion, Button, Select, Stack, Text } from "@mantine/core";
import { useState } from "react";
import type { PublishedLayout } from "@/app/layout/fetchPublishedLayouts";
import type { LayoutSummary } from "@/app/layout/fetchUserLayouts";

export type CastLayouts = {
  own: ReadonlyArray<LayoutSummary>;
  published: ReadonlyArray<PublishedLayout>;
};

type Props = {
  gameId: number;
  layouts: CastLayouts;
};

export default function BrowserSourceSection({ gameId, layouts }: Props) {
  const [message, setMessage] = useState<null | string>(null);
  const copyLink = async (layout: LayoutSummary) => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/stream/${gameId}/${layout.id}`,
      );
      setMessage(`Copied the stream link for ${layout.name}`);
    } catch {
      setMessage("Couldn't copy the stream link");
    }
  };
  return (
    <Accordion.Item value="browser_source">
      <Accordion.Control>Browser Source</Accordion.Control>
      <Accordion.Panel>
        <Stack>
          <Select
            label="Copy stream link"
            placeholder={
              layouts.own.length === 0 ? "No saved layouts" : "Choose a layout"
            }
            disabled={layouts.own.length === 0}
            data={layouts.own.map((layout) => ({
              value: String(layout.id),
              label: layout.name,
            }))}
            value={null}
            onChange={async (layoutId) => {
              const layout = layouts.own.find((l) => String(l.id) === layoutId);
              if (layout != null) {
                await copyLink(layout);
              }
            }}
          />
          <Select
            label="Published layouts"
            placeholder={
              layouts.published.length === 0
                ? "No published layouts"
                : "Choose a layout"
            }
            disabled={layouts.published.length === 0}
            data={layouts.published.map((layout) => ({
              value: String(layout.id),
              label: layout.name,
            }))}
            renderOption={({ option }) => (
              <div>
                <Text size="sm">{option.label}</Text>
                <Text size="xs" c="dimmed">
                  {
                    layouts.published.find((l) => String(l.id) === option.value)
                      ?.creatorName
                  }
                </Text>
              </div>
            )}
            value={null}
            onChange={async (layoutId) => {
              const layout = layouts.published.find(
                (l) => String(l.id) === layoutId,
              );
              if (layout != null) {
                await copyLink(layout);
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
