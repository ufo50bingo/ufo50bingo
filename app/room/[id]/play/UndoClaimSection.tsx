import { BingosyncColor } from "@/app/color";
import { FeedColorMark, NewFeedItem } from "@/app/fetchFeed";
import {
  Accordion,
  Alert,
  Button,
  Group,
  Select,
  Stack,
  Text,
} from "@mantine/core";
import { useState } from "react";
import { useServerOffsetContext } from "../ServerOffsetContext";

export type UndoableClaim = {
  goalIndex: number;
  name: string;
};

type Props = {
  claims: ReadonlyArray<UndoableClaim>;
  sendEvents: (newEvent: ReadonlyArray<NewFeedItem>) => Promise<boolean>;
  userId: number;
  selectedColor: BingosyncColor;
};

export default function UndoClaimSection({
  claims,
  sendEvents,
  userId,
  selectedColor,
}: Props) {
  const { getServerMsFromClientMs } = useServerOffsetContext();
  const [selectedGoalIndex, setSelectedGoalIndex] = useState<null | number>(
    null,
  );
  const [isConfirming, setIsConfirming] = useState(false);
  // just in case the claim isn't valid anymore
  const selected =
    claims.find((claim) => claim.goalIndex === selectedGoalIndex) ?? null;
  return (
    <Accordion.Item value="undo_claim">
      <Accordion.Control>Undo a Claim</Accordion.Control>
      <Accordion.Panel>
        <Stack>
          <Alert>
            You can also click during a countdown to undo a claim before the new
            square appears
          </Alert>
          <Select
            placeholder={
              claims.length === 0 ? "No claims to undo" : "Choose a claim"
            }
            disabled={claims.length === 0}
            data={claims.map((claim) => ({
              value: String(claim.goalIndex),
              label: claim.name,
            }))}
            value={selected != null ? String(selected.goalIndex) : null}
            onChange={(value) => {
              setSelectedGoalIndex(value != null ? Number(value) : null);
              setIsConfirming(false);
            }}
          />
          {isConfirming && selected != null ? (
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setIsConfirming(false)}>
                Cancel
              </Button>
              <Button
                color="red"
                onClick={async () => {
                  setIsConfirming(false);
                  setSelectedGoalIndex(null);
                  const clearFeedItem: FeedColorMark = {
                    type: "color_mark",
                    time: getServerMsFromClientMs(Date.now()) / 1000,
                    userId,
                    color: selectedColor,
                    squareIndex: selected.goalIndex,
                    isClear: true,
                  };
                  await sendEvents([clearFeedItem]);
                }}
              >
                Confirm undo
              </Button>
            </Group>
          ) : (
            <Button
              disabled={selected == null}
              onClick={() => setIsConfirming(true)}
            >
              Undo claim
            </Button>
          )}
        </Stack>
      </Accordion.Panel>
    </Accordion.Item>
  );
}
