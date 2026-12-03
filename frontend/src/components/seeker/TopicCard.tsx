// src/components/seeker/TopicCard.tsx — a topic card (icon + photo, title, summary, Read More).
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Icon from "./Icon";
import Photo from "./Photo";

type T = { slug: string; title: string; summary: string; icon: string; theme: string; image: string; imageAlt: string };

export default function TopicCard({ t, readMore }: { t: T; readMore: string }) {
  return (
    <Link href={`/explore/topics/${t.slug}`} className="sk-tcard">
      <span className="sk-tcard-top">
        <span className={`sk-tcard-icon sk-t-${t.theme}`} aria-hidden="true"><Icon name={t.icon} /></span>
        <Photo src={t.image} alt="" className="sk-tcard-photo" />
      </span>
      <span className="sk-tcard-title">{t.title}</span>
      <span className="sk-tcard-text">{t.summary}</span>
      <span className="sk-tcard-link">{readMore} <ArrowRight aria-hidden="true" /></span>
    </Link>
  );
}
