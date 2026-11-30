import { Metadata } from "next";
import { DRAFT_STREAM_LAYOUT } from "../../draftStreamLayout";
import StreamClient from "../../StreamClient";

export const metadata: Metadata = {
  title: "UFO 50 Bingo Stream",
};

export default function StreamPage() {
  // TODO: fill in real data
  return <StreamClient layout={DRAFT_STREAM_LAYOUT} />;
}
