"use client";

import type { FullParsedGame } from "../fetchFeed";
import {
  getBackgroundImageStyle,
  parseBackgroundImageUrl,
} from "../layout/backgroundImage";
import WidgetContent, { getWidgetPositionStyle } from "../layout/WidgetContent";
import useMatchState from "../layout/useMatchState";
import useFeedSocket from "../room/[id]/common/useFeedSocket";
import type { StreamLayout } from "./draftStreamLayout";

export type StreamProps = {
  game: FullParsedGame;
  layout: StreamLayout;
};

// TODO: Add audio
const noAudio = () => {};

export default function Stream({ game, layout }: StreamProps) {
  const { feed } = useFeedSocket({
    gameId: game.game.id,
    initialFeed: game.feed,
    boardStateParams: game.game,
    userId: null,
    playAudio: noAudio,
    token: null,
    isPlay: false,
  });
  const match = useMatchState(game, feed);
  const backgroundImageUrl =
    layout.showBackgroundOnStream && layout.backgroundImageUrl != null
      ? parseBackgroundImageUrl(layout.backgroundImageUrl)
      : null;
  return (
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
          <WidgetContent widget={widget} match={match} />
        </div>
      ))}
    </div>
  );
}
