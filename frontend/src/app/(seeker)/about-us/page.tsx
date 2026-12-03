// /about-us — About: mission and expert panel sections (each with a photo).
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PageHero from "@/components/seeker/PageHero";
import Photo from "@/components/seeker/Photo";
import { SmallFooter } from "@/components/seeker/Footers";
import { getContent } from "@/lib/server/content";

export const instant = false; // per-student page, rendered at request time

export const metadata: Metadata = { title: "About Us | Kisii University Digital Wellbeing" };

export default async function AboutUsPage() {
  const [a, footer] = await Promise.all([getContent("seeker.about"), getContent("seeker.footer")]);
  return (
    <main>
      <PageHero hero={a.hero} />
      <div className="sk-body sk-stack">
        {a.sections.map((s) => (
          <section key={s.id} id={s.id} className="sk-panel sk-split">
            <div>
              <h2 className="sk-h2 sk-h2-lg">{s.title}</h2>
              <p className="sk-lead">{s.text}</p>
              {s.buttonLabel && s.buttonHref && <Link href={s.buttonHref} className="sk-btn sk-btn-grad">{s.buttonLabel}<ArrowRight aria-hidden="true" /></Link>}
            </div>
            <Photo src={s.image} alt={s.imageAlt} className="sk-split-photo" />
          </section>
        ))}
      </div>
      <SmallFooter f={footer} />
    </main>
  );
}
