"use client";

import { createContext, useContext, useMemo } from "react";
import useLocalBool from "../localStorage/useLocalBool";

type RelativeTimeContextType = {
  isRelativeTimePlay: boolean;
  setIsRelativeTimePlay: (newIsRelativeTime: boolean) => void;
  isRelativeTimeCast: boolean;
  setIsRelativeTimeCast: (newIsRelativeTime: boolean) => void;
};

const RelativeTimeContext = createContext<RelativeTimeContextType>({
  isRelativeTimePlay: false,
  setIsRelativeTimePlay: () => {},
  isRelativeTimeCast: false,
  setIsRelativeTimeCast: () => {},
});

// whether the room feeds show times like "5m" instead of clock times
export function RelativeTimeContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isRelativeTimePlay, setIsRelativeTimePlay] = useLocalBool({
    key: "relative-time-play",
    defaultValue: false,
  });
  const [isRelativeTimeCast, setIsRelativeTimeCast] = useLocalBool({
    key: "relative-time-cast",
    defaultValue: false,
  });
  const value: RelativeTimeContextType = useMemo(
    () => ({
      isRelativeTimePlay,
      setIsRelativeTimePlay,
      isRelativeTimeCast,
      setIsRelativeTimeCast,
    }),
    [
      isRelativeTimePlay,
      setIsRelativeTimePlay,
      isRelativeTimeCast,
      setIsRelativeTimeCast,
    ],
  );
  return (
    <RelativeTimeContext.Provider value={value}>
      {children}
    </RelativeTimeContext.Provider>
  );
}

export function useRelativeTimeContext() {
  return useContext(RelativeTimeContext);
}
