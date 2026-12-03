// /home — the first page a student sees after signing in.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, HeartPulse } from "lucide-react";
import CheckInBar from "@/components/seeker/CheckInBar";
import StoryButton from "@/components/seeker/StoryButton";
import Rich from "@/components/seeker/Rich";
import Photo from "@/components/seeker/Photo";
import Icon from "@/components/seeker/Icon";
import { BigFooter } from "@/components/seeker/Footers";
import { getContent } from "@/lib/server/content";

export const instant = false; // per-student page, rendered at request time

export const metadata: Metadata = { title: "Home | Kisii University Digital Wellbeing" };

export default async function HomePage() {
  const [home, footer] = await Promise.all([getContent("seeker.home"), getContent("seeker.footer")]);
  const h = home.hero;
  return (
    <main className="sk-home">
      <CheckInBar c={home.checkIn} />
      <section className="sk-home-hero" aria-labelledby="sk-home-title">
        <Photo src={h.image} alt={h.imageAlt} position={h.imagePosition} className="sk-home-photo" />
        <div className="sk-home-shade" aria-hidden="true" />
        <p className="sk-home-script" aria-hidden="true">{h.script}<span className="sk-home-heart">&#9825;</span></p>
        <div className="sk-home-text">
          <h1 id="sk-home-title" className="sk-home-title">
            <span className="sk-home-l1"><Rich parts={h.line1} /></span>
            <span className="sk-home-l2"><Rich parts={h.line2} /></span>
          </h1>
          <p className="sk-home-p"><Rich parts={h.text} /></p>
          <div className="sk-home-btns">
            <Link href={h.primaryHref} className="sk-btn sk-btn-pink">
              <HeartPulse aria-hidden="true" fill="currentColor" stroke="#C23BE0" />
              {h.primaryLabel}
              <ArrowRight aria-hidden="true" />
            </Link>
            <StoryButton label={h.storyLabel} url={h.storyVideoUrl} />
          </div>
        </div>
      </section>
      <ul className="sk-home-cards">
        {home.cards.map((c) => (
          <li key={c.title}>
            <Link href={c.href} className={`sk-hcard sk-t-${c.theme}`}>
              <span className="sk-hcard-icon" aria-hidden="true"><Icon name={c.icon} /></span>
              <span className="sk-hcard-body">
                <span className="sk-hcard-title">{c.title}</span>
                <span className="sk-hcard-text">{c.text}</span>
                <span className="sk-hcard-link">{c.linkLabel} <ArrowRight aria-hidden="true" /></span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <BigFooter f={footer} />
    </main>
  );
}
