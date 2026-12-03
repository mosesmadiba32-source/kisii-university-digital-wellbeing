import SiteHeader from "@/components/landing/SiteHeader";
import Hero from "@/components/landing/Hero";
import ServiceCards from "@/components/landing/ServiceCards";
import GettingStarted from "@/components/landing/GettingStarted";
import SiteFooter from "@/components/landing/SiteFooter";
import NeedHelpButton from "@/components/landing/NeedHelpButton";

export default function Home() {
  return (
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
  );
}
