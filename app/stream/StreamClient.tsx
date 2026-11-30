"use client";

import dynamic from "next/dynamic";
import { ServerOffsetContextProvider } from "../room/[id]/ServerOffsetContext";
import type { StreamProps } from "./Stream";

const Stream = dynamic(() => import("./Stream"), { ssr: false });

export default function StreamClient(props: StreamProps) {
  return (
    <ServerOffsetContextProvider>
      <Stream {...props} />
    </ServerOffsetContextProvider>
  );
}
