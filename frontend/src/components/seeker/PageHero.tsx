// src/components/seeker/PageHero.tsx — the dark hero at the top of every inner student page.
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Rich from "./Rich";
import Photo from "./Photo";

type Hero = {
  title: { text: string; accent?: string; swoosh?: boolean }[];
  subtitle: string;
  buttonLabel?: string;
  buttonHref?: string;
  image?: string;
  imageAlt?: string;
  imagePosition?: string;
};

export default function PageHero({ hero, swoosh = false, children }: { hero: Hero; swoosh?: boolean; children?: React.ReactNode }) {
  return (
    <section className="sk-hero">
      {hero.image ? <Photo src={hero.image} alt={hero.imageAlt ?? ""} position={hero.imagePosition} className="sk-hero-photo" /> : null}
      <div className="sk-hero-shade" aria-hidden="true" />
      <div className="sk-hero-in">
        <h1 className="sk-hero-title"><Rich parts={hero.title} /></h1>
        <p className={`sk-hero-sub${swoosh ? " sk-underline" : ""}`}>{hero.subtitle}</p>
        {children}
        {hero.buttonLabel && hero.buttonHref && (
          <Link href={hero.buttonHref} className="sk-btn sk-btn-grad sk-hero-btn">
            {hero.buttonLabel}
            <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </div>
      <svg className="sk-hero-wave" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40 C260 70 520 20 780 34 C1040 48 1240 18 1440 30 L1440 70 L0 70 Z" fill="#F5F4FD" />
      </svg>
    </section>
  );
}
