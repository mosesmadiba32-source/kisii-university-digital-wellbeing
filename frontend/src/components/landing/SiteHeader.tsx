import Link from "next/link";
import { ArrowRight, UserRound } from "lucide-react";
import { HEADER, LINKS } from "@/content/landing";
import { HeaderRibbon } from "./Decor";

const CREST_FILE: string | null = null; // set to "/brand/kisii-university-crest.png" when the owner supplies the file

export default function SiteHeader() {
  return (
    <header className="lp-header">
      <HeaderRibbon />
      <div className="lp-canvas lp-header-inner">
        <div className="lp-crest" aria-hidden={CREST_FILE ? undefined : true}>
          {CREST_FILE && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={CREST_FILE} alt="Kisii University crest" width={78} height={66} />
          )}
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
        <Link href={LINKS.signIn} className="lp-signin" aria-label={HEADER.signIn}>
          <UserRound size={20} fill="currentColor" aria-hidden="true" />
          <span className="lp-signin-text">{HEADER.signIn}</span>
        </Link>
        <Link href={LINKS.getStarted} className="lp-hdr-cta">
          {HEADER.getStarted}
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
