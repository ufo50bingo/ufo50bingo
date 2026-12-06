import { Alert, Button, Drawer, SegmentedControl, Stack } from "@mantine/core";
import ColorSelector from "../common/ColorSelector";
import { useState } from "react";
import { FeedColorMark, NewFeedItem } from "@/app/fetchFeed";
import { useServerOffsetContext } from "../ServerOffsetContext";
import { BingosyncColor, COLORS } from "@/app/color";
import BoardState from "@/app/match/[id]/BoardState";
import useNow from "../common/useNow";

type Props = {
  userId: number;
  squareNames: ReadonlyArray<string>;
  boardState: BoardState;
  editingIndex: number;
  setEditingIndex: (newEditingIndex: null | number) => unknown;
  sendEvents: (newEvent: ReadonlyArray<NewFeedItem>) => Promise<boolean>;
  isLockout: boolean;
};

export default function EditSquare({
  userId,
  squareNames,
  boardState,
  editingIndex,
  setEditingIndex,
  sendEvents,
  isLockout,
}: Props) {
  const [newColor, setNewColor] = useState<null | BingosyncColor>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { getServerMsFromClientMs } = useServerOffsetContext();
  const activeColors = [...boardState.squares[editingIndex]];
  const now = useNow(isLockout ? boardState.getLastRevealTime() : null);
  // lockout only
  const view = isLockout ? boardState.getCellView(editingIndex, now) : null;
  const lastClaim = boardState.cells[editingIndex].at(-1);
  // for non-lockout you have to manually choose whether to clear or mark a color
  // for lockout, a dimmed square can be cleared or given a new color
  const canAssignDimmed = view?.isDimmed && view.secondsUntilReveal == null;
  // show the selector for non-lockout or if the square is dimmed
  const canChooseClear = view == null || view.isDimmed;
  const [isClearRaw, setIsClearRaw] = useState(
    activeColors.length > 0 || lastClaim != null,
  );

  const isClear =
    view == null
      ? isClearRaw
      : view.color != null && (!canAssignDimmed || isClearRaw);
  const showColorSelector = !isLockout || !isClear;
  const selectableColors = isClear
    ? activeColors
    : COLORS.filter((color) => !activeColors.includes(color));

  const selectedColor =
    newColor != null && selectableColors.includes(newColor) ? newColor : null;

  return (
    <Drawer.Root
      position="right"
      opened={true}
      onClose={() => setEditingIndex(null)}
      size={300}
    >
      <Drawer.Overlay backgroundOpacity={0} />
      <Drawer.Content style={{ boxShadow: "-0.2em 0 0.4em black" }}>
        <Drawer.Header>
          <Drawer.Title>{isClear ? "Clear" : "Assign"} Square</Drawer.Title>
          <Drawer.CloseButton />
        </Drawer.Header>
        <Drawer.Body>
          <Stack>
            <Alert
              color="red"
              title="Please be absolutely certain you need to manually change this square. If you aren't sure, pause the game and carefully review the VOD."
            />
            <span>
              <strong>{squareNames[editingIndex]}</strong>
            </span>
            {canChooseClear && (
              <SegmentedControl
                data={[
                  { label: "Clear color", value: "clear" },
                  {
                    label: isLockout ? "Assign color" : "Add color",
                    value: "add",
                    disabled: view != null && !canAssignDimmed,
                  },
                ]}
                value={isClear ? "clear" : "add"}
                onChange={(value) => {
                  setIsClearRaw(value === "clear");
                  setNewColor(null);
                }}
              />
            )}
            {showColorSelector && (
              <ColorSelector
                label={isClear ? "Color to clear" : "New color"}
                color={selectedColor}
                setColor={setNewColor}
                colors={selectableColors}
              />
            )}
            <Button
              disabled={
                isSaving || (showColorSelector && selectedColor == null)
              }
              onClick={async () => {
                setIsSaving(true);
                const color =
                  isLockout && isClear ? lastClaim!.color : selectedColor!;
                const squareIndex =
                  view == null
                    ? editingIndex
                    : isClear
                      ? lastClaim!.goalIndex
                      : view.goalIndex;
                try {
                  const event: FeedColorMark = {
                    type: "color_mark",
                    userId,
                    time: getServerMsFromClientMs(Date.now()) / 1000,
                    squareIndex,
                    color,
                    isClear,
                  };
                  await sendEvents([event]);
                  setEditingIndex(null);
                } finally {
                  setIsSaving(false);
                }
              }}
            >
              Confirm {isClear ? "Clear" : "Assignment"}
            </Button>
          </Stack>
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}
