import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { HERO, LINKS } from "@/content/landing";
import ModalLink from "@/components/modals/ModalLink";
import HeroPhotoPanels from "./HeroPhotoPanels";
import { HeroWave } from "./Decor";

export default function Hero() {
  return (
    <section className="lp-hero" aria-labelledby="lp-hero-title">
      <div className="lp-canvas lp-hero-inner">
        <div className="lp-hero-text">
          <h1 id="lp-hero-title" className="lp-h1">
            <span className="lp-h1-a">{HERO.line1}</span>
            <span className="lp-h1-b">{HERO.line2}</span>
          </h1>
          <p className="lp-hero-p">{HERO.text}</p>
          <div className="lp-hero-btns">
            <ModalLink to="started" className="lp-btn-primary">
              {HERO.primary}
              <ArrowRight size={22} aria-hidden="true" />
            </ModalLink>
            <Link href={LINKS.learnMore} className="lp-btn-outline">
              {HERO.secondary}
              <Play size={16} fill="currentColor" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
      <HeroPhotoPanels />
      <HeroWave />
    </section>
  );
}
