// src/components/modals/ModalPage.tsx
// The popup's own page (/sign-in, /get-started, /terms, /privacy, /about): site header, the popup
// centred at its design width, site footer. Used for direct links, bookmarks and no-JavaScript visitors.
import SiteHeader from "@/components/landing/SiteHeader";
import SiteFooter from "@/components/landing/SiteFooter";
import SiteModal from "./SiteModal";
import SiteModalsProvider from "./SiteModalsProvider";
import type { ModalKey } from "./paths";

export default function ModalPage({ which }: { which: ModalKey }) {
  return (
    <SiteModalsProvider>
      <div className="landing">
        <SiteHeader />
        <main className="sm-pagebg">
          <SiteModal which={which} mode="page" />
        </main>
        <SiteFooter />
      </div>
    </SiteModalsProvider>
  );
}
