// /services/counselling — Counselling & Support: What We Offer + Need Immediate Help.
import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, HandHeart } from "lucide-react";
import PageHero from "@/components/seeker/PageHero";
import UrgentLink from "@/components/urgent/UrgentLink";
import { SmallFooter } from "@/components/seeker/Footers";
import { getContent } from "@/lib/server/content";

export const instant = false; // per-student page, rendered at request time

export const metadata: Metadata = { title: "Counselling & Support | Kisii University Digital Wellbeing" };

export default async function CounsellingPage() {
  const [c, footer] = await Promise.all([getContent("seeker.counselling"), getContent("seeker.footer")]);
  return (
    <main>
      <PageHero hero={c.hero} swoosh />
      <div className="sk-body sk-two">
        <section className="sk-panel">
          <h2 className="sk-h2">{c.offerTitle}</h2>
          <ul className="sk-checks sk-checks-lg">
            {c.offer.map((x) => <li key={x}><CheckCircle2 aria-hidden="true" fill="#22C55E" stroke="#FFFFFF" />{x}</li>)}
          </ul>
        </section>
        <section className="sk-panel sk-panel-help">
          <HandHeart className="sk-help-icon" aria-hidden="true" />
          <h2>{c.helpTitle}</h2>
          <p>{c.helpText}</p>
          <UrgentLink className="sk-btn sk-btn-grad">{c.helpButton}<ArrowRight aria-hidden="true" /></UrgentLink>
        </section>
      </div>
      <SmallFooter f={footer} />
    </main>
  );
}
