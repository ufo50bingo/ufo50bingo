import { useEffect, useState } from "react";
import { useServerOffsetContext } from "../ServerOffsetContext";

const TICK_MS = 250;

// updates until the `until` time is reached
export default function useNow(until: null | number): number {
  const { getServerMsFromClientMs } = useServerOffsetContext();
  const [now, setNow] = useState(
    () => getServerMsFromClientMs(Date.now()) / 1000,
  );
  useEffect(() => {
    if (until == null) {
      return;
    }
    const interval = setInterval(() => {
      const newNow = getServerMsFromClientMs(Date.now()) / 1000;
      setNow(newNow);
      if (newNow >= until) {
        clearInterval(interval);
      }
    }, TICK_MS);
    return () => clearInterval(interval);
  }, [getServerMsFromClientMs, until]);
  return now;
}
