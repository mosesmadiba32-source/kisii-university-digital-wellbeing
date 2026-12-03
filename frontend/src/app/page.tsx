import SiteHeader from "@/components/landing/SiteHeader";
import Hero from "@/components/landing/Hero";
import ServiceCards from "@/components/landing/ServiceCards";
import GettingStarted from "@/components/landing/GettingStarted";
import SiteFooter from "@/components/landing/SiteFooter";
import NeedHelpButton from "@/components/landing/NeedHelpButton";
import UrgentSupportProvider from "@/components/urgent/UrgentSupportProvider";
import { getUrgentSupport } from "@/lib/urgent-support";

export default async function Home() {
  const urgentSupport = await getUrgentSupport();
  return (
    <UrgentSupportProvider data={urgentSupport}>
      <div className="landing">
        <SiteHeader />
        <main>
          <Hero />
          <ServiceCards />
          <GettingStarted />
        </main>
        <SiteFooter />
        <NeedHelpButton />
      </div>
    </UrgentSupportProvider>
  );
}
