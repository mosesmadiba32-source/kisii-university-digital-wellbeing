// src/components/modals/AboutModal.tsx
"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Eye, HandHeart, Info, ShieldCheck, Star, UsersRound } from "lucide-react";
import { useSiteText } from "@/components/site/SiteText";
import { Brand, Wave } from "./parts";

const ICONS = { "shield-check": ShieldCheck, eye: Eye, star: Star, users: UsersRound } as const;

export default function AboutModal({ closeButton }: { closeButton: ReactNode }) {
  const c = useSiteText().modals.about;
  return (
    <div className="ab">
      <div className="ab-photo">
        <Image src="/images/landing/01-campus-building.png" alt={c.imageAlt} fill unoptimized sizes="460px" style={{ objectFit: "cover", objectPosition: "62% 45%" }} />
      </div>
      <Wave className="ab-wave" variant="top" />
      <header className="ab-head">
        <Brand prefix="ab" />
        {closeButton}
      </header>

      <div className="ab-intro">
        <span className="ab-info" aria-hidden="true"><Info /></span>
        <div className="ab-text">
          <div className="ab-tgroup">
            <h2 id="sm-about-title" className="ab-title">{c.title}</h2>
            <p className="ab-tagline">{c.tagline}</p>
          </div>
          <p className="ab-para">{c.intro}</p>
        </div>
      </div>

      <ul className="ab-cards">
        {c.cards.map((card) => {
          const Icon = ICONS[card.icon as keyof typeof ICONS];
          return (
            <li key={card.title} className={`ab-card ab-${card.theme}`}>
              <Icon className="ab-card-icon" aria-hidden="true" fill={card.icon === "eye" ? "none" : "currentColor"} stroke={card.icon === "shield-check" ? "#FFFFFF" : "currentColor"} />
              <h3 className="ab-card-title">{card.title}</h3>
              <span className="ab-card-line" aria-hidden="true" />
              <p className="ab-card-text">{card.text}</p>
            </li>
          );
        })}
      </ul>

      <div className="ab-commit">
        <HandHeart className="ab-commit-icon" aria-hidden="true" />
        <span className="ab-cdiv" aria-hidden="true" />
        <div className="ab-commit-text">
          <h3 className="ab-commit-title">{c.commitmentTitle}</h3>
          <p className="ab-commit-p">{c.commitmentText}</p>
        </div>
        <p className="ab-script">
          {c.script}
          <svg className="ab-swoosh" viewBox="0 0 220 14" aria-hidden="true">
            <path d="M4 10 C70 4 150 2 216 4" stroke="#0004DC" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </svg>
        </p>
      </div>

      <footer className="ab-foot">
        <svg className="ab-foot-wave" viewBox="0 0 1199 60" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="abFootWave" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#3A2CF0" />
              <stop offset="0.5" stopColor="#6A1CF8" />
              <stop offset="1" stopColor="#3A2CF0" />
            </linearGradient>
          </defs>
          <path d="M0 30 C300 4 600 40 900 22 C1030 14 1120 8 1199 4 L1199 60 L0 60 Z" fill="url(#abFootWave)" />
          <path d="M0 46 C300 28 620 52 900 40 C1040 34 1130 30 1199 26 L1199 60 L0 60 Z" fill="#000C70" />
        </svg>
        <p className="ab-foot-text">
          <span>
            {c.footerLeft}
            <strong>{c.footerBold}</strong>
            {c.footerAfterBold}
          </span>
          <span className="ab-foot-sep" aria-hidden="true">|</span>
          <span>{c.footerRight}</span>
        </p>
      </footer>
    </div>
  );
}
