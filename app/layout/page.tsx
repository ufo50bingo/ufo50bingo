import { Metadata } from "next";
import getSession from "../getSession";
import fetchUserLayouts from "./fetchUserLayouts";
import LayoutsPage from "./LayoutsPage";

export const metadata: Metadata = {
  title: "UFO 50 Bingo Layout Editor",
  description: "Edit your casting layout",
};

export default async function LayoutPage() {
  const session = await getSession();
  const layouts =
    session != null ? await fetchUserLayouts(Number(session.user.id)) : [];
  return <LayoutsPage layouts={layouts} />;
}
