// /explore/[category] — one category (for example The Concern Index), same pattern as Explore.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHero from "@/components/seeker/PageHero";
import TopicCard from "@/components/seeker/TopicCard";
import { SmallFooter } from "@/components/seeker/Footers";
import { getContent } from "@/lib/server/content";

export const instant = false; // per-student page, rendered at request time

type P = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { category } = await params;
  const ex = await getContent("seeker.explore");
  const c = ex.categories.find((x) => x.slug === category);
  return { title: `${c?.title ?? "Explore"} | Kisii University Digital Wellbeing` };
}

export default async function CategoryPage({ params }: P) {
  const { category } = await params;
  const [ex, topics, footer] = await Promise.all([getContent("seeker.explore"), getContent("seeker.topics"), getContent("seeker.footer")]);
  const c = ex.categories.find((x) => x.slug === category);
  if (!c) notFound();
  const list = topics.filter((t) => t.categories.includes(c.slug));
  const words = c.title.split(" ");
  const title = [{ text: words.slice(0, -1).join(" ") + (words.length > 1 ? " " : "") }, { text: words[words.length - 1], accent: "cyan" }];
  return (
    <main>
      <PageHero hero={{ title, subtitle: c.description, buttonLabel: ex.viewAll, buttonHref: "/explore?all=1" }} swoosh />
      <div className="sk-body">
        {list.length === 0 ? (
          <p className="sk-empty">{ex.categoryEmpty}</p>
        ) : (
          <ul className="sk-topics">
            {list.map((t) => <li key={t.slug}><TopicCard t={t} readMore={ex.readMore} /></li>)}
          </ul>
        )}
      </div>
      <SmallFooter f={footer} />
    </main>
  );
}
