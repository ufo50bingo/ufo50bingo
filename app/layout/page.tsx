import { Metadata } from "next";
import NewLayout from "./NewLayout";

export const metadata: Metadata = {
  title: "UFO 50 Bingo Layout Editor",
  description: "Edit your casting layout",
};

export default function LayoutPage() {
  return <NewLayout />;
}
