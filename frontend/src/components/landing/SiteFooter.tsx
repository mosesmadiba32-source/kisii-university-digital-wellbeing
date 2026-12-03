import Link from "next/link";
import { FOOTER, LINKS } from "@/content/landing";

export default function SiteFooter() {
  return (
    <footer className="lp-footer">
      <p className="lp-footer-line">
        <Link href={LINKS.terms}>{FOOTER.terms}</Link>
        <span className="lp-sep" aria-hidden="true">|</span>
        <Link href={LINKS.privacy}>{FOOTER.privacy}</Link>
        <span className="lp-sep" aria-hidden="true">|</span>
        <span>{FOOTER.copyright}</span>
      </p>
    </footer>
  );
}
