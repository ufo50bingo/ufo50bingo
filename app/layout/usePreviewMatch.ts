import { useCallback, useState } from "react";
import type { FullParsedGame } from "../fetchFeed";
import fetchPreviewGame from "./fetchPreviewGame";
import { SAMPLE_GAME } from "./sampleGame";

export type PreviewMatch = {
  matchId: null | number;
  game: FullParsedGame;
  isLoading: boolean;
  error: null | string;
  load: (matchId: null | number) => Promise<void>;
};

export default function usePreviewMatch(
  initialGame: null | FullParsedGame,
): PreviewMatch {
  const [game, setGame] = useState(initialGame);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<null | string>(null);

  const load = useCallback(async (matchId: null | number) => {
    setError(null);
    if (matchId == null) {
      setGame(null);
      return;
    }
    setIsLoading(true);
    try {
      const loaded = await fetchPreviewGame(matchId);
      if (loaded == null) {
        setError(`Couldn't find match ${matchId}`);
      } else {
        setGame(loaded);
      }
    } catch {
      setError(`Couldn't load match ${matchId}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    matchId: game?.game.id ?? null,
    game: game ?? SAMPLE_GAME,
    isLoading,
    error,
    load,
  };
}
