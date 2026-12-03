import { FOOTER } from "@/content/landing";
import ModalLink from "@/components/modals/ModalLink";

export default function SiteFooter() {
  return (
    <footer className="lp-footer">
      <p className="lp-footer-line">
        <ModalLink to="terms">{FOOTER.terms}</ModalLink>
        <span className="lp-sep" aria-hidden="true">|</span>
        <ModalLink to="privacy">{FOOTER.privacy}</ModalLink>
        <span className="lp-sep" aria-hidden="true">|</span>
        <ModalLink to="about">{FOOTER.copyright}</ModalLink>
      </p>
    </footer>
  );
}
