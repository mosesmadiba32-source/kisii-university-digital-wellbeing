// src/components/modals/GettingStartedModal.tsx
"use client";

import type { ReactNode } from "react";
import { ArrowRight, HeartPulse, Laptop, Mail, Rocket, ShieldCheck } from "lucide-react";
import { useSiteText } from "@/components/site/SiteText";
import { GoTo, Wave } from "./parts";

const ICONS = { mail: Mail, laptop: Laptop, heart: HeartPulse } as const;

export default function GettingStartedModal({ mode, closeButton }: { mode: "overlay" | "page"; closeButton: ReactNode }) {
  const c = useSiteText().modals.started;
  return (
    <div className="gs">
      <header className="gs-head">
        <Wave className="gs-wave" variant="top" />
        <span className="gs-rocket" aria-hidden="true"><Rocket /></span>
        <span className="gs-hdiv" aria-hidden="true" />
        <div className="gs-htext">
          <h2 id="sm-started-title" className="gs-title">{c.title}</h2>
          <p className="gs-sub">{c.subtitle}</p>
        </div>
        {closeButton}
      </header>

      <ol className="gs-steps">
        {c.steps.map((s, i) => {
          const Icon = ICONS[s.icon as keyof typeof ICONS];
          return (
            <li key={s.title} className="gs-step">
              <span className="gs-badge" aria-hidden="true">{i + 1}</span>
              <h3 className="gs-step-title">{s.title}</h3>
              <p className="gs-step-text">{s.text}</p>
              <span className={`gs-step-icon gs-icon-${s.icon}`} aria-hidden="true">
                <Icon fill={s.icon === "heart" ? "currentColor" : "none"} stroke={s.icon === "heart" ? "#FFFFFF" : "currentColor"} strokeWidth={2.2} />
              </span>
              {i < c.steps.length - 1 && <ArrowRight className="gs-arrow" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>

      <div className="gs-safe">
        <ShieldCheck className="gs-shield" aria-hidden="true" fill="currentColor" stroke="#FFFFFF" />
        <div>
          <p className="gs-safe-title">{c.safeTitle}</p>
          <p className="gs-safe-text">{c.safeText}</p>
        </div>
      </div>

      <GoTo to="signin" mode={mode} className="gs-cta">
        {c.button}
        <ArrowRight aria-hidden="true" />
      </GoTo>
      <GoTo to="about" mode={mode} className="gs-more">
        {c.learnMore}
        <ArrowRight aria-hidden="true" />
      </GoTo>
    </div>
  );
}
