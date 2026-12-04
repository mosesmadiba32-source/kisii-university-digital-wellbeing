import Image from "next/image";
import { ArrowRight, UserRound } from "lucide-react";
import { getPublicContent } from "@/lib/server/content";
import ModalLink from "@/components/modals/ModalLink";
import { HeaderRibbon } from "./Decor";

export default async function SiteHeader() {
  const [{ header: HEADER }, settings] = await Promise.all([getPublicContent("site.landing"), getPublicContent("app.settings")]);
  return (
    <header className="lp-header">
      <HeaderRibbon />
      <div className="lp-canvas lp-header-inner">
        <div className="lp-crest">
          <Image
            src={settings.crest}
            alt={HEADER.crestAlt}
            width={496}
            height={455}
            unoptimized
            priority
          />
        </div>
        <p className="lp-uni">
          <span>{HEADER.universityLine1}</span>
          <span>{HEADER.universityLine2}</span>
        </p>
        <span className="lp-divider" aria-hidden="true" />
        <p className="lp-product">
          <span className="lp-digital">{HEADER.productWord1}</span>{" "}
          <span className="lp-wellbeing">{HEADER.productWord2}</span>
        </p>
        <ModalLink to="signin" className="lp-signin" ariaLabel={HEADER.signIn}>
          <UserRound size={20} fill="currentColor" aria-hidden="true" />
          <span className="lp-signin-text">{HEADER.signIn}</span>
        </ModalLink>
        <ModalLink to="started" className="lp-hdr-cta">
          {HEADER.getStarted}
          <ArrowRight size={18} aria-hidden="true" />
        </ModalLink>
      </div>
    </header>
  );
}
