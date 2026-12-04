import { getPublicContent } from "@/lib/server/content";
import ModalLink from "@/components/modals/ModalLink";

export default async function SiteFooter() {
  const { footer: FOOTER } = await getPublicContent("site.landing");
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
