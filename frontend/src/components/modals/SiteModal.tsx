// src/components/modals/SiteModal.tsx
// Shared popup frame: dark overlay, centred panel at the design's exact width, close button,
// focus trap and open/close animation. The content of each popup lives in its own file.
"use client";

import Link from "next/link";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import SignInModal from "./SignInModal";
import GettingStartedModal from "./GettingStartedModal";
import TermsModal from "./TermsModal";
import AboutModal from "./AboutModal";
import PrivacyModal from "./PrivacyModal";
import type { ModalKey } from "./paths";
import "./modals.css";

// Design size of each popup in pixels (measured from the approved 1536 x 1024 design images).
export const DESIGN: Record<ModalKey, { w: number; h: number; label: string }> = {
  signin: { w: 606, h: 771, label: "sm-signin-title" },
  started: { w: 773, h: 667, label: "sm-started-title" },
  terms: { w: 1140, h: 834, label: "sm-terms-title" },
  about: { w: 1199, h: 846, label: "sm-about-title" },
  privacy: { w: 1088, h: 878, label: "sm-privacy-title" },
};

type Props = {
  which: ModalKey;
  mode: "overlay" | "page";
  state?: "open" | "closing";
  onClose?: () => void;
};

export default function SiteModal({ which, mode, state = "open", onClose }: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const d = DESIGN[which];

  useEffect(() => {
    if (mode === "overlay") closeRef.current?.focus();
  }, [mode, which]);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (mode !== "overlay" || e.key !== "Tab" || !panelRef.current) return;
    const items = panelRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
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

  const closeButton =
    mode === "overlay" ? (
      <button ref={closeRef} type="button" className="sm-close" onClick={onClose} aria-label="Close">
        <X aria-hidden="true" />
      </button>
    ) : (
      <Link href="/" className="sm-close" aria-label="Close">
        <X aria-hidden="true" />
      </Link>
    );

  return (
    <div className="sm-root" data-mode={mode} data-state={state} data-modal={which}>
      {mode === "overlay" && <div className="sm-overlay" onClick={onClose} aria-hidden="true" />}
      <section
        ref={panelRef}
        className="sm-panel"
        style={{ "--dw": d.w, "--dh": d.h } as React.CSSProperties}
        role={mode === "overlay" ? "dialog" : "region"}
        aria-modal={mode === "overlay" ? true : undefined}
        aria-labelledby={d.label}
        onKeyDown={onKeyDown}
      >
        <div className="sm-inner">
          {which === "signin" && <SignInModal mode={mode} closeButton={closeButton} />}
          {which === "started" && <GettingStartedModal mode={mode} closeButton={closeButton} />}
          {which === "terms" && <TermsModal mode={mode} closeButton={closeButton} onDone={onClose} />}
          {which === "about" && <AboutModal closeButton={closeButton} />}
          {which === "privacy" && <PrivacyModal mode={mode} closeButton={closeButton} onDone={onClose} />}
        </div>
      </section>
    </div>
  );
}
