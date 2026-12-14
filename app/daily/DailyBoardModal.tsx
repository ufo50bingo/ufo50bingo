import { Button, Modal, Stack } from "@mantine/core";
import { DailyFeedRow } from "../db";
import { IconClipboard } from "@tabler/icons-react";
import Board from "../Board";
import { useMemo, useRef } from "react";
import getBoardAtIndex from "./getBoardAtIndex";
import getDailyOverlays from "./getDailyOverlays";
import StandardBoardWrapper from "../StandardBoardWrapper";
import { BingosyncColor } from "../color";
import useSoloBoard from "../useSoloBoard";
import { copyAsImage } from "./copyAsImage";

type Props = {
  board: ReadonlyArray<string>;
  feedIndex: number;
  feedWithDuration: [number, DailyFeedRow][];
  isMobile: boolean;
  onClose: () => unknown;
  color: BingosyncColor;
};

export default function DailyBoardModal({
  board: rawBoard,
  feedIndex,
  feedWithDuration,
  isMobile,
  onClose,
  color,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const squareColors = useMemo(() => {
    const boardMarked = getBoardAtIndex(
      feedWithDuration.map((item) => item[1]),
      feedIndex,
    );
    return rawBoard.map((_, index) => (boardMarked[index] ? [color] : []));
  }, [feedWithDuration, feedIndex, color, rawBoard]);
  const board = useSoloBoard(rawBoard, squareColors);
  const overlays = useMemo(
    () => getDailyOverlays(feedIndex, feedWithDuration),
    [feedIndex, feedWithDuration],
  );

  return (
    <Modal
      fullScreen={isMobile}
      centered={true}
      onClose={onClose}
      opened={true}
      size="auto"
      withCloseButton={true}
    >
      <Stack>
        <div ref={ref}>
          <StandardBoardWrapper>
            {" "}
            <Board
              squareNames={board.squareNames}
              squareColors={board.squareColors}
              squareStates={board.squareStates}
              overlays={overlays}
              onClickSquare={() => {}}
              boardCover={null}
              shownDifficulties={["general"]}
              viewerColor={color}
              canShowRecent={false}
            />
          </StandardBoardWrapper>
        </div>
        <Button
          leftSection={<IconClipboard size={16} />}
          onClick={async () => {
            const board = ref.current;
            if (board == null) {
              return;
            }
            await copyAsImage(board);
          }}
        >
          Copy to Clipboard
        </Button>
      </Stack>
    </Modal>
  );
}
