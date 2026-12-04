// src/components/modals/TermsModal.tsx
// Terms popup. "Accept & Continue" is enabled only after the box is ticked; it records
// the accepted terms version in this browser and closes the popup.
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Check, FileText, ShieldCheck } from "lucide-react";
import { useSiteText } from "@/components/site/SiteText";
import { Brand, Wave } from "./parts";

export const TERMS_STORAGE_KEY = "kdw-terms-accepted";

export default function TermsModal({ mode, closeButton, onDone }: { mode: "overlay" | "page"; closeButton: ReactNode; onDone?: () => void }) {
  const c = useSiteText().modals.terms;
  const [agreed, setAgreed] = useState(false);
  const router = useRouter();

  const accept = () => {
    try {
      window.localStorage.setItem(TERMS_STORAGE_KEY, JSON.stringify({ version: c.version, at: new Date().toISOString() }));
    } catch {
      /* storage unavailable: acceptance is asked again next time */
    }
    if (mode === "overlay") onDone?.();
    else router.push("/");
  };

  return (
    <div className="tc">
      <header className="tc-head">
        <Wave className="tc-wave" variant="top" />
        <Brand prefix="tc" />
        {closeButton}
      </header>

      <div className="tc-intro">
        <span className="tc-icon" aria-hidden="true">
          <FileText />
          <ShieldCheck className="tc-icon-badge" fill="#1A1AC8" stroke="#FFFFFF" />
        </span>
        <div>
          <h2 id="sm-terms-title" className="tc-title">{c.title}</h2>
          <p className="tc-sub">{c.subtitle}</p>
        </div>
      </div>

      <div className="tc-list" tabIndex={0} aria-label={c.title}>
        {c.sections.map((s, i) => (
          <section key={s.title} className="tc-sec">
            <span className="tc-badge" aria-hidden="true">{i + 1}</span>
            <div>
              <h3 className="tc-sec-title">{s.title}</h3>
              {s.text && <p className="tc-sec-text">{s.text}</p>}
              {s.intro && <p className="tc-sec-text">{s.intro}</p>}
              {s.bullets.length > 0 && (
                <ul className="tc-bullets">
                  {s.bullets.map((b) => <li key={b}>{b}</li>)}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>

      <footer className="tc-foot">
        <label className="tc-agree">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>{c.agree}</span>
        </label>
        <div className="tc-actions">
          {mode === "overlay" ? (
            <button type="button" className="tc-close" onClick={onDone}>{c.close}</button>
          ) : (
            <Link href="/" className="tc-close">{c.close}</Link>
          )}
          <button type="button" className="tc-accept" disabled={!agreed} onClick={accept}>
            <Check aria-hidden="true" />
            {c.accept}
          </button>
        </div>
      </footer>
    </div>
  );
}
