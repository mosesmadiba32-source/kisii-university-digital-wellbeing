// /explore — topics and concerns: search, five category cards, popular topics.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import PageHero from "@/components/seeker/PageHero";
import Icon from "@/components/seeker/Icon";
import TopicCard from "@/components/seeker/TopicCard";
import { SmallFooter } from "@/components/seeker/Footers";
import { getContent } from "@/lib/server/content";

export const instant = false; // per-student page, rendered at request time

export const metadata: Metadata = { title: "Explore | Kisii University Digital Wellbeing" };

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ q?: string; all?: string }> }) {
  const { q = "", all } = await searchParams;
  const [ex, topics, footer] = await Promise.all([getContent("seeker.explore"), getContent("seeker.topics"), getContent("seeker.footer")]);
  const query = q.trim().toLowerCase().slice(0, 80);
  const shown = query
    ? topics.filter((t) => `${t.title} ${t.summary} ${t.whatText} ${t.tips.join(" ")}`.toLowerCase().includes(query))
    : all
      ? topics
      : topics.filter((t) => t.popular);

  return (
    <main>
      <PageHero hero={{ title: ex.hero.title, subtitle: ex.hero.subtitle }} swoosh>
        <form className="sk-search" action="/explore" role="search">
          <input name="q" defaultValue={q} placeholder={ex.hero.searchPlaceholder} aria-label={ex.hero.searchPlaceholder} maxLength={80} />
          <button type="submit" aria-label={ex.hero.searchLabel}><Search aria-hidden="true" /></button>
        </form>
        <span className="sk-brain" aria-hidden="true"><Icon name="brain" /></span>
      </PageHero>
      <div className="sk-body">
        <ul className="sk-cats">
          {ex.categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/explore/${c.slug}`} className={`sk-cat sk-t-${c.theme}`}>
                <Icon name={c.icon} />
                <span>{c.title}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="sk-row-head">
          <h2 className="sk-h2">{query ? `${ex.resultsFor} “${q}”` : all ? ex.allTopicsTitle : ex.popularTitle}</h2>
          {!query && !all && <Link href="/explore?all=1" className="sk-more">{ex.viewAll} <ArrowRight aria-hidden="true" /></Link>}
        </div>
        {shown.length === 0 ? (
          <p className="sk-empty">{ex.noResults}</p>
        ) : (
          <ul className="sk-topics">
            {shown.map((t) => <li key={t.slug}><TopicCard t={t} readMore={ex.readMore} /></li>)}
          </ul>
        )}
      </div>
      <SmallFooter f={footer} />
    </main>
  );
}
