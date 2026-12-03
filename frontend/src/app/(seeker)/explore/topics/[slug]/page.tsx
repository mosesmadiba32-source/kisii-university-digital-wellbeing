// /explore/topics/[slug] — one topic (design: Anxiety & Stress).
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Headphones } from "lucide-react";
import Photo from "@/components/seeker/Photo";
import { SmallFooter } from "@/components/seeker/Footers";
import { getContent } from "@/lib/server/content";

export const instant = false; // per-student page, rendered at request time

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const t = (await getContent("seeker.topics")).find((x) => x.slug === slug);
  return { title: `${t?.title ?? "Topic"} | Kisii University Digital Wellbeing` };
}

export default async function TopicPage({ params }: P) {
  const { slug } = await params;
  const [topics, tp, footer] = await Promise.all([getContent("seeker.topics"), getContent("seeker.topicPage"), getContent("seeker.footer")]);
  const t = topics.find((x) => x.slug === slug);
  if (!t) notFound();
  const idx = t.title.lastIndexOf(t.titleAccent);
  const before = idx >= 0 ? t.title.slice(0, idx) : t.title;
  const accent = idx >= 0 ? t.titleAccent : "";
  return (
    <main>
      <section className="sk-topic-hero">
        <Photo src={t.image} alt={t.imageAlt} className="sk-topic-photo" />
        <div className="sk-hero-shade" aria-hidden="true" />
        <div className="sk-hero-in">
          <h1 className="sk-hero-title">{before}<span className="sk-accent sk-accent-cyan">{accent}</span></h1>
          <p className="sk-hero-sub sk-underline">{t.tagline}</p>
        </div>
      </section>
      <div className="sk-topic-body">
        <div className="sk-topic-main">
          <h2 className="sk-h2">{t.whatTitle}</h2>
          <p className="sk-lead">{t.whatText}</p>
          <h2 className="sk-h2">{t.tipsTitle}</h2>
          <ul className="sk-checks">
            {t.tips.map((x) => <li key={x}><CheckCircle2 aria-hidden="true" fill="#22C55E" stroke="#FFFFFF" />{x}</li>)}
          </ul>
          <Link href={tp.backHref} className="sk-btn sk-btn-grad"><ArrowLeft aria-hidden="true" />{tp.back}</Link>
        </div>
        <aside className="sk-support">
          <Headphones className="sk-support-icon" aria-hidden="true" />
          <h2>{tp.supportTitle}</h2>
          <p>{tp.supportText}</p>
          <Link href={tp.supportHref} className="sk-btn sk-btn-grad">{tp.supportButton}<ArrowRight aria-hidden="true" /></Link>
        </aside>
      </div>
      <SmallFooter f={footer} />
    </main>
  );
}
