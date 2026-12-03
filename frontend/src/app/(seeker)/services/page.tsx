// /services — Our Services: two service cards and the Support Features list.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, HandHeart } from "lucide-react";
import PageHero from "@/components/seeker/PageHero";
import Icon from "@/components/seeker/Icon";
import { SmallFooter } from "@/components/seeker/Footers";
import { getContent } from "@/lib/server/content";

export const instant = false; // per-student page, rendered at request time

export const metadata: Metadata = { title: "Our Services | Kisii University Digital Wellbeing" };

export default async function ServicesPage() {
  const [s, footer] = await Promise.all([getContent("seeker.services"), getContent("seeker.footer")]);
  return (
    <main>
      <PageHero hero={s.hero} />
      <div className="sk-body">
        <ul className="sk-svc">
          {s.cards.map((c) => (
            <li key={c.href}>
              <Link href={c.href} className="sk-svc-card">
                <Icon name={c.icon} className="sk-svc-icon" />
                <span className="sk-svc-title">{c.title}</span>
                <span className="sk-svc-text">{c.text}</span>
                <span className="sk-svc-link">{c.linkLabel} <ArrowRight aria-hidden="true" /></span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="sk-features">
          <div>
            <h2 className="sk-h2">{s.featuresTitle}</h2>
            <ul className="sk-checks">
              {s.features.map((x) => <li key={x}><CheckCircle2 aria-hidden="true" fill="#22C55E" stroke="#FFFFFF" />{x}</li>)}
            </ul>
          </div>
          <span className="sk-features-art" aria-hidden="true"><HandHeart /></span>
        </div>
      </div>
      <SmallFooter f={footer} />
    </main>
  );
}
