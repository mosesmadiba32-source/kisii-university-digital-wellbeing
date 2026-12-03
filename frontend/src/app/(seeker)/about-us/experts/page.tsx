// /about-us/experts — Our Expert Advisory Panel: Who We Are + panel members (all admin-managed).
import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import PageHero from "@/components/seeker/PageHero";
import Photo from "@/components/seeker/Photo";
import { SmallFooter } from "@/components/seeker/Footers";
import { getContent } from "@/lib/server/content";

export const instant = false; // per-student page, rendered at request time

export const metadata: Metadata = { title: "Our Expert Advisory Panel | Kisii University Digital Wellbeing" };

export default async function ExpertsPage() {
  const [e, footer] = await Promise.all([getContent("seeker.experts"), getContent("seeker.footer")]);
  return (
    <main>
      <PageHero hero={e.hero} />
      <div className="sk-body sk-stack">
        <section className="sk-panel sk-split">
          <div>
            <h2 className="sk-h2 sk-h2-lg">{e.whoTitle}</h2>
            <p className="sk-lead sk-lead-lg">{e.whoText}</p>
          </div>
          <Photo src={e.whoImage} alt={e.whoImageAlt} className="sk-split-photo" />
        </section>
        {e.members.length > 0 && (
          <section id="team" className="sk-team">
            <h2 className="sk-h2">{e.teamTitle}</h2>
            <ul>
              {e.members.map((m) => (
                <li key={m.id} className="sk-member">
                  {m.photo ? <Photo src={m.photo} alt={m.name} className="sk-member-photo" /> : <span className="sk-member-photo sk-member-none" aria-hidden="true"><UserRound /></span>}
                  <strong>{m.name}</strong>
                  <span>{m.role}</span>
                  <p>{m.bio}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <SmallFooter f={footer} />
    </main>
  );
}
