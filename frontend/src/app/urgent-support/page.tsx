import type { Metadata } from "next";
import SiteHeader from "@/components/landing/SiteHeader";
import SiteFooter from "@/components/landing/SiteFooter";
import UrgentSupportPanel from "@/components/urgent/UrgentSupportPanel";
import { getUrgentSupport } from "@/lib/urgent-support";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getUrgentSupport();
  return { title: `${settings.title} | Kisii University Digital Wellbeing` };
}

export default async function UrgentSupportPage() {
  const data = await getUrgentSupport();
  return (
    <div className="landing">
      <SiteHeader />
      <main className="usp-page-bg">
        <UrgentSupportPanel data={data} mode="page" />
      </main>
      <SiteFooter />
    </div>
  );
}
