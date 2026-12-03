import { useEffect, useState } from "react";
import { useServerOffsetContext } from "../ServerOffsetContext";

export default function useRelativeTimeNow(
  isRelativeTime: boolean,
): null | number {
  const { getServerMsFromClientMs } = useServerOffsetContext();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isRelativeTime) {
      return;
    }
    const interval = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isRelativeTime]);

  return isRelativeTime ? getServerMsFromClientMs(nowMs) / 1000 : null;
}
