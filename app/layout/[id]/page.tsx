import { Metadata } from "next";
import { notFound } from "next/navigation";
import getSession from "../../getSession";
import fetchLayout from "../fetchLayout";
import fetchPreviewGame from "../fetchPreviewGame";
import LayoutEditorClient from "../LayoutEditorClient";

export const metadata: Metadata = {
  title: "UFO 50 Bingo Layout Editor",
  description: "Edit your casting layout",
};

export default async function SavedLayoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: idStr } = await params;
  const id = Number(idStr);
  if (!Number.isInteger(id)) {
    notFound();
  }
  const layout = await fetchLayout(id);
  if (layout == null) {
    notFound();
  }
  const session = await getSession();
  const { previewMatchId } = layout.settings;
  const initialPreviewGame =
    previewMatchId != null ? await fetchPreviewGame(previewMatchId) : null;
  return (
    <LayoutEditorClient
      key={layout.id}
      initialLayout={layout}
      initialPreviewGame={initialPreviewGame}
      isReadOnly={
        session == null || Number(session.user.id) !== layout.creatorId
      }
    />
  );
}
