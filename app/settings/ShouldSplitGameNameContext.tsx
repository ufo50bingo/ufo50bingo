"use client";

import { createContext, useContext, useMemo } from "react";
import useLocalBool from "../localStorage/useLocalBool";

type ShouldSplitGameNameContextType = {
  shouldSplitGameNamePlay: boolean;
  setShouldSplitGameNamePlay: (newShouldSplitGameName: boolean) => void;
  shouldSplitGameNameCast: boolean;
  setShouldSplitGameNameCast: (newShouldSplitGameName: boolean) => void;
};

const ShouldSplitGameNameContext =
  createContext<ShouldSplitGameNameContextType>({
    shouldSplitGameNamePlay: false,
    setShouldSplitGameNamePlay: () => {},
    shouldSplitGameNameCast: false,
    setShouldSplitGameNameCast: () => {},
  });

export function ShouldSplitGameNameContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [shouldSplitGameNamePlay, setShouldSplitGameNamePlay] = useLocalBool({
    key: "split-play",
    defaultValue: true,
  });
  const [shouldSplitGameNameCast, setShouldSplitGameNameCast] = useLocalBool({
    key: "split-cast",
    defaultValue: true,
  });
  const value: ShouldSplitGameNameContextType = useMemo(
    () => ({
      shouldSplitGameNamePlay,
      setShouldSplitGameNamePlay,
      shouldSplitGameNameCast,
      setShouldSplitGameNameCast,
    }),
    [
      shouldSplitGameNamePlay,
      setShouldSplitGameNamePlay,
      shouldSplitGameNameCast,
      setShouldSplitGameNameCast,
    ],
  );
  return (
    <ShouldSplitGameNameContext.Provider value={value}>
      {children}
    </ShouldSplitGameNameContext.Provider>
  );
}

export function useShouldSplitGameNameContext() {
  return useContext(ShouldSplitGameNameContext);
}
