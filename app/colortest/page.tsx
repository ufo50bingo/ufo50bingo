"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Button, Code, Stack, TextInput } from "@mantine/core";
import Board from "../Board";
import StandardBoardWrapper from "../StandardBoardWrapper";
import {
  BingosyncColor,
  COLOR_INFO,
  COLORS,
  getColorGradient,
  getColorHex,
} from "../color";
import ColorSelector from "../room/[id]/common/ColorSelector";
import getDefaultDifficultyCounts from "../createboard/getDefaultDifficultyCounts";
import ufoGenerator from "../generator/ufoGenerator";
import { STANDARD_UFO } from "../pastas/standardUfo";

export default dynamic(() => Promise.resolve(ColorTest), { ssr: false });

function ColorTest() {
  const [squareNames] = useState(() =>
    ufoGenerator(
      {
        ...STANDARD_UFO,
        category_counts: getDefaultDifficultyCounts(STANDARD_UFO, 8, 8),
      },
      8,
      8,
    ),
  );
  const [colors, setColors] = useState(COLORS);
  const [color, setColor] = useState<BingosyncColor>("red");
  const [squareColors, setSquareColors] = useState<
    ReadonlyArray<ReadonlyArray<BingosyncColor>>
  >(squareNames.map((_, i) => COLORS.slice(i, i + 1)));
  const [highlights, setHighlights] = useState<
    ReadonlyArray<ReadonlyArray<BingosyncColor>>
  >(
    squareNames.map((_, i) =>
      i < COLORS.length
        ? []
        : COLORS.slice(i - COLORS.length, i - COLORS.length + 1),
    ),
  );
  const [customHex, setCustomHex] = useState("#da4440");
  const [customGradient, setCustomGradient] = useState("");

  const toggle = (
    list: ReadonlyArray<ReadonlyArray<BingosyncColor>>,
    index: number,
  ): ReadonlyArray<ReadonlyArray<BingosyncColor>> =>
    list.map((c, i) =>
      i !== index || color == null
        ? c
        : c.includes(color)
          ? c.filter((x) => x !== color)
          : [...c, color],
    );

  return (
    <Stack>
      <StandardBoardWrapper rows={8} columns={8} minSquareWidth={105}>
        <Board
          squareNames={squareNames}
          squareColors={squareColors}
          highlights={highlights}
          onClickSquare={(index) =>
            setSquareColors(toggle(squareColors, index))
          }
          onRightClickSquare={(index) =>
            setHighlights(toggle(highlights, index))
          }
          shownDifficulties={[]}
          viewerColor={null}
          boardCover={null}
          rows={8}
          columns={8}
          canShowRecent={false}
        />
      </StandardBoardWrapper>
      <ColorSelector
        label="Color"
        color={color}
        setColor={setColor}
        colors={colors}
      />
      {color != null && (
        <Code block>
          {getColorHex(color)}
          {"\n"}
          {getColorGradient(color)}
        </Code>
      )}
      <TextInput
        label="Custom hex"
        value={customHex}
        onChange={(e) => setCustomHex(e.target.value)}
      />
      <TextInput
        label="Custom gradient (optional)"
        placeholder="linear-gradient(#ff00ff, #aa00aa)"
        value={customGradient}
        onChange={(e) => setCustomGradient(e.target.value)}
      />
      <Button
        onClick={() => {
          const key = `custom${colors.length}` as BingosyncColor;
          (COLOR_INFO as unknown as object[]).push({
            key,
            name: customHex,
            hex: customHex,
            emoji: "",
            gradient:
              customGradient || `linear-gradient(${customHex}, ${customHex})`,
          });
          setColors([...colors, key]);
          setColor(key);
        }}
      >
        Add custom color
      </Button>
    </Stack>
  );
}
