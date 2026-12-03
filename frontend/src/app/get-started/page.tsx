import type { Metadata } from "next";
import ModalPage from "@/components/modals/ModalPage";
import content from "@/content/site-modals.json";

export const metadata: Metadata = { title: `${content.started.title} | Kisii University Digital Wellbeing` };

export default function Page() {
  return <ModalPage which="started" />;
}
