// src/components/urgent/UrgentSupportPanel.tsx
// The "Need help now" panel. Contains NO content: every word, number and link comes from `data`.
"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowRight, CalendarDays, Lightbulb, Phone, PhoneCall, X } from "lucide-react";
import { telDigits, type UrgentSupportData } from "@/lib/urgent-support";
import HelpCard from "./HelpCard";
import { ShieldPlusSolid, WarningTriangle } from "./marks";
import "./urgent.css";

type Props = {
  data: UrgentSupportData;
  mode: "overlay" | "page";
  state?: "open" | "closing";
  onClose?: () => void;
};

export default function UrgentSupportPanel({ data, mode, state = "open", onClose }: Props) {
  const { settings: s, contacts } = data;
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (mode === "overlay") closeRef.current?.focus();
  }, [mode]);

  // Keep Tab inside the panel while it is open as an overlay.
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (mode !== "overlay" || e.key !== "Tab" || !panelRef.current) return;
    const items = panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="usp-root" data-mode={mode} data-state={state}>
      {mode === "overlay" && <div className="usp-overlay" onClick={onClose} aria-hidden="true" />}
      <div className="usp-frame">
        <section
          ref={panelRef}
          className="usp-panel"
          role={mode === "overlay" ? "dialog" : "region"}
          aria-modal={mode === "overlay" ? true : undefined}
          aria-labelledby="usp-title"
          aria-describedby="usp-sub"
          onKeyDown={onKeyDown}
        >
          <div className="usp-inner">
            <div className="usp-pinned">
              <header className="usp-head">
                <span className="usp-warn" aria-hidden="true">
                  <WarningTriangle />
                </span>
                <div className="usp-head-text">
                  <h2 id="usp-title" className="usp-title">{s.title}</h2>
                  <p id="usp-sub" className="usp-sub">{s.subtitle}</p>
                </div>
                {mode === "overlay" ? (
                  <button ref={closeRef} type="button" className="usp-close" onClick={onClose} aria-label="Close">
                    <X aria-hidden="true" />
                  </button>
                ) : (
                  <Link href="/" className="usp-close" aria-label="Close">
                    <X aria-hidden="true" />
                  </Link>
                )}
              </header>

              <div className="usp-danger">
                <span className="usp-danger-icon" aria-hidden="true">
                  <PhoneCall fill="currentColor" />
                </span>
                <span className="usp-danger-div" aria-hidden="true" />
                <p className="usp-danger-label">{s.dangerLabel}</p>
                <div className="usp-danger-btns">
                  {s.emergencyButtons.map((b) => (
                    <a key={b.label + b.phone} href={`tel:${telDigits(b.phone)}`} className="usp-emg">
                      <Phone aria-hidden="true" fill="currentColor" />
                      {b.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="usp-scroll">
              {s.enabled && contacts.length > 0 && (
                <>
                  <div className="usp-section">
                    <span className="usp-shield" aria-hidden="true">
                      <ShieldPlusSolid />
                    </span>
                    <h3 className="usp-section-title">{s.sectionTitle}</h3>
                  </div>
                  <ul className="usp-grid">
                    {contacts.map((c, i) => (
                      <li key={c.id} style={{ "--i": i } as CSSProperties}>
                        <HelpCard contact={c} />
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {s.enabled && (
                <>
                  <div className="usp-now">
                    <div className="usp-now-head">
                      <span className="usp-now-icon" aria-hidden="true">
                        <Lightbulb />
                      </span>
                      <h3 className="usp-now-title">{s.whatNowTitle}</h3>
                    </div>
                    <ol className="usp-steps" style={{ "--n": s.whatNowSteps.length } as CSSProperties}>
                      {s.whatNowSteps.map((step, i) => (
                        <li key={i} className="usp-step">
                          <span className="usp-badge" aria-hidden="true">{i + 1}</span>
                          <span className="usp-step-text">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="usp-nonurgent">
                    <span className="usp-cal" aria-hidden="true">
                      <CalendarDays />
                    </span>
                    <div className="usp-nu-text">
                      <h3 className="usp-nu-title">{s.nonUrgentTitle}</h3>
                      <p className="usp-nu-sub">{s.nonUrgentSubtitle}</p>
                    </div>
                    <Link href={s.nonUrgentHref} className="usp-nu-btn">
                      {s.nonUrgentButtonLabel}
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
