// src/components/modals/PrivacyModal.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, BookOpen, Check, Handshake, Lock, Settings, Shield, ShieldCheck } from "lucide-react";
import { useSiteText } from "@/components/site/SiteText";
import { Brand, Wave } from "./parts";
import { MODAL_PATHS } from "./paths";


function SectionIcon({ name }: { name: string }) {
  if (name === "handshake") return <Handshake fill="currentColor" stroke="#FFFFFF" />;
  if (name === "shield-check") return <ShieldCheck fill="currentColor" stroke="#FFFFFF" />;
  if (name === "gear") return <Settings fill="currentColor" stroke="#FFFFFF" />;
  return (
    <span className="pp-shield-lock">
      <Shield fill="currentColor" />
      <Lock className="pp-shield-lock-in" stroke="#FFFFFF" />
    </span>
  );
}

export default function PrivacyModal({ mode, closeButton, onDone }: { mode: "overlay" | "page"; closeButton: ReactNode; onDone?: () => void }) {
  const c = useSiteText().modals.privacy;
  return (
    <div className="pp">
      <div className="pp-photo">
        <Image src="/images/landing/01-campus-building.png" alt={c.imageAlt} fill unoptimized sizes="330px" style={{ objectFit: "cover", objectPosition: "55% 40%" }} />
      </div>
      <Wave className="pp-wave" variant="top" />
      <header className="pp-head">
        <Brand prefix="pp" />
        {closeButton}
      </header>

      <div className="pp-hero">
        <span className="pp-shield" aria-hidden="true">
          <Shield className="pp-shield-body" fill="url(#ppShieldGrad)" stroke="#5A6CFF" />
          <svg width="0" height="0" aria-hidden="true">
            <defs>
              <linearGradient id="ppShieldGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#4A5CFF" />
                <stop offset="1" stopColor="#2A1AE0" />
              </linearGradient>
            </defs>
          </svg>
          <Lock className="pp-shield-lock-big" stroke="#FFFFFF" />
          <span className="pp-shield-ok"><Check /></span>
        </span>
        <div className="pp-htext">
          <h2 id="sm-privacy-title" className="pp-title">{c.title}</h2>
          <p className="pp-tagline">{c.tagline}</p>
          <p className="pp-intro">{c.intro}</p>
        </div>
      </div>

      <div className="pp-list" tabIndex={0} aria-label={c.title}>
        {c.sections.map((s, i) => (
          <section key={s.title} className="pp-sec">
            <span className={`pp-badge ${i % 2 === 0 ? "is-purple" : "is-blue"}`} aria-hidden="true">{i + 1}</span>
            <span className="pp-tile" aria-hidden="true"><SectionIcon name={s.icon} /></span>
            <div className="pp-sec-body">
              <h3 className="pp-sec-title">{s.title}</h3>
              {s.text && <p className="pp-sec-text">{s.text}</p>}
              {s.intro && <p className="pp-sec-text">{s.intro}</p>}
              {s.bullets.length > 0 && (
                <ul className="pp-bullets">
                  {s.bullets.map((b) => <li key={b}>{b}</li>)}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>

      <footer className="pp-foot">
        {mode === "overlay" ? (
          <a className="pp-read" href={MODAL_PATHS.privacy}>
            <BookOpen aria-hidden="true" />
            {c.readFull}
            <ArrowRight aria-hidden="true" />
          </a>
        ) : (
          <span className="pp-read-spacer" />
        )}
        {mode === "overlay" ? (
          <button type="button" className="pp-ok" onClick={onDone}>
            <Check aria-hidden="true" />
            {c.understand}
          </button>
        ) : (
          <Link href="/" className="pp-ok">
            <Check aria-hidden="true" />
            {c.understand}
          </Link>
        )}
      </footer>
      <div className="pp-band">
        <span aria-hidden="true" />
        <p>{c.band}</p>
        <span aria-hidden="true" />
      </div>
    </div>
  );
}
