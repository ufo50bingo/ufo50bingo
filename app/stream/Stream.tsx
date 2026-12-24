"use client";

import { useMemo } from "react";
import type { FullParsedGame } from "../fetchFeed";
import {
  getBackgroundImageStyle,
  parseBackgroundImageUrl,
} from "../layout/backgroundImage";
import ForceDarkMode from "../layout/ForceDarkMode";
import WidgetContent, { getWidgetPositionStyle } from "../layout/WidgetContent";
import useMatchState from "../layout/useMatchState";
import useFeedSocket from "../room/[id]/common/useFeedSocket";
import useSoundPlayer from "../room/[id]/play/useSoundPlayer";
import type { StreamLayout } from "./draftStreamLayout";

export type StreamProps = {
  game: FullParsedGame;
  layout: StreamLayout;
};

export default function Stream({ game, layout }: StreamProps) {
  const playAudio = useSoundPlayer(layout.settings.sounds);
  const { rows, cols, isLockout, layers, layerRevealSeconds } = game.game;
  const boardStateParams = useMemo(
    () => ({ rows, cols, isLockout, layers, layerRevealSeconds }),
    [rows, cols, isLockout, layers, layerRevealSeconds],
  );
  const { feed } = useFeedSocket({
    gameId: game.game.id,
    initialFeed: game.feed,
    boardStateParams,
    userId: null,
    playAudio,
    token: null,
    isPlay: false,
    initialDuration: game.game.initialDuration,
  });
  const match = useMatchState(game, feed);
  const backgroundImageUrl =
    layout.showBackgroundOnStream && layout.backgroundImageUrl != null
      ? parseBackgroundImageUrl(layout.backgroundImageUrl)
      : null;
  return (
    <ForceDarkMode>
      <div
        style={{
          position: "relative",
          width: layout.width,
          height: layout.height,
          overflow: "hidden",
          ...(backgroundImageUrl != null
            ? getBackgroundImageStyle(backgroundImageUrl)
            : null),
        }}
      >
        {layout.widgets.map((widget) => (
          <div key={widget.id} style={getWidgetPositionStyle(widget)}>
            <WidgetContent
              widget={widget}
              match={match}
              display={layout.settings.display}
            />
          </div>
        ))}
      </div>
    </ForceDarkMode>
  );
}
