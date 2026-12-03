// src/components/seeker/CheckInBar.tsx — Home "Quick Check-In": pick a mood, press Get Guidance.
// Saves the mood, then shows guidance. "Overwhelmed" also opens the Need help now panel.
"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, ClipboardCheck, Send } from "lucide-react";
import Icon from "./Icon";
import { saveCheckIn } from "@/app/(seeker)/actions";
import { useUrgentSupport } from "@/components/urgent/UrgentSupportProvider";

type Mood = { key: string; label: string; icon: string };
type C = { title: string; question: string; note: string; button: string; moods: Mood[]; pickFirst: string };
type Result = { message: string; label: string; href: string; openUrgent: boolean };

export default function CheckInBar({ c }: { c: C }) {
  const [mood, setMood] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [hint, setHint] = useState(false);
  const [pending, start] = useTransition();
  const urgent = useUrgentSupport();

  const go = () => {
    if (!mood) return setHint(true);
    start(async () => {
      const r = await saveCheckIn(mood);
      if (r.ok) {
        setResult({ message: r.message, label: r.label, href: r.href, openUrgent: r.openUrgent });
        if (r.openUrgent) urgent?.open(null);
      }
    });
  };

  return (
    <section className="sk-checkin" aria-labelledby="sk-checkin-title">
      <div className="sk-checkin-head">
        <span className="sk-checkin-icon" aria-hidden="true"><ClipboardCheck /></span>
        <div>
          <h2 id="sk-checkin-title">{c.title}</h2>
          <p>{c.question}</p>
        </div>
      </div>
      <span className="sk-checkin-div" aria-hidden="true" />
      <div className="sk-checkin-moods">
        <div role="radiogroup" aria-label={c.question} className="sk-moods">
          {c.moods.map((m) => (
            <button
              key={m.key}
              type="button"
              role="radio"
              aria-checked={mood === m.key}
              className={`sk-mood${mood === m.key ? " is-on" : ""}`}
              onClick={() => {
                setMood(m.key);
                setHint(false);
                setResult(null);
              }}
            >
              <Icon name={m.icon} />
              {m.label}
            </button>
          ))}
        </div>
        <p className="sk-checkin-note" role="status">
          {result ? (
            <>
              {result.message}{" "}
              <Link href={result.href} className="sk-checkin-link">{result.label} <ArrowRight aria-hidden="true" /></Link>
            </>
          ) : hint ? (
            c.pickFirst
          ) : (
            c.note
          )}
        </p>
      </div>
      <span className="sk-checkin-div" aria-hidden="true" />
      <button type="button" className="sk-btn sk-btn-grad sk-checkin-go" onClick={go} disabled={pending}>
        <Send aria-hidden="true" fill="currentColor" />
        {c.button}
        <ArrowRight aria-hidden="true" />
      </button>
    </section>
  );
}
