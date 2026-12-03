// /services/options — Available Support Options (same pattern as Our Services cards).
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PageHero from "@/components/seeker/PageHero";
import Icon from "@/components/seeker/Icon";
import UrgentLink from "@/components/urgent/UrgentLink";
import { SmallFooter } from "@/components/seeker/Footers";
import { getContent } from "@/lib/server/content";

export const instant = false; // per-student page, rendered at request time

export const metadata: Metadata = { title: "Support Options | Kisii University Digital Wellbeing" };

export default async function OptionsPage() {
  const [o, footer] = await Promise.all([getContent("seeker.options"), getContent("seeker.footer")]);
  return (
    <main>
      <PageHero hero={o.hero} />
      <div className="sk-body">
        <ul className="sk-svc sk-svc-4">
          {o.options.map((c) => {
            const inner = (
              <>
                <Icon name={c.icon} className="sk-svc-icon" />
                <span className="sk-svc-title">{c.title}</span>
                <span className="sk-svc-text">{c.text}</span>
                <span className="sk-svc-link">{c.linkLabel} <ArrowRight aria-hidden="true" /></span>
              </>
            );
            return (
              <li key={c.title}>
                {c.href === "#urgent" ? <UrgentLink className="sk-svc-card">{inner}</UrgentLink> : <Link href={c.href} className="sk-svc-card">{inner}</Link>}
              </li>
            );
          })}
        </ul>
      </div>
      <SmallFooter f={footer} />
    </main>
  );
}
