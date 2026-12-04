import type { Metadata } from "next";
import ModalPage from "@/components/modals/ModalPage";
import { getPublicContent } from "@/lib/server/content";

export async function generateMetadata(): Promise<Metadata> {
  const c = await getPublicContent("site.modals");
  return { title: `${c.started.title} | Kisii University Digital Wellbeing` };
}

export default function Page() {
  return <ModalPage which="started" />;
}
