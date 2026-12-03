// src/components/urgent/UrgentSupportProvider.tsx
// Holds open/close state for the "Need help now" panel, the address-bar change to /urgent-support,
// Esc / Back handling, scroll lock and focus return.
"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { UrgentSupportData } from "@/lib/urgent-support";
import UrgentSupportPanel from "./UrgentSupportPanel";

type Phase = "closed" | "open" | "closing";
type Ctx = { isOpen: boolean; open: (from?: HTMLElement | null) => void };

const UrgentCtx = createContext<Ctx | null>(null);
export const useUrgentSupport = () => useContext(UrgentCtx);

const PANEL_PATH = "/urgent-support";
const CLOSE_MS = 200;

export default function UrgentSupportProvider({ data, children }: { data: UrgentSupportData; children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("closed");
  const phaseRef = useRef<Phase>("closed");
  const opener = useRef<HTMLElement | null>(null);
  const pushed = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const was = phaseRef.current;
    phaseRef.current = phase;
    // Return focus to the button that opened the panel, once the page is no longer inert.
    if (phase === "closed" && was !== "closed") opener.current?.focus();
  }, [phase]);

  const finishClose = useCallback(() => {
    if (phaseRef.current === "closed") return;
    setPhase("closing");
    window.clearTimeout(timer.current);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = window.setTimeout(() => setPhase("closed"), reduced ? 0 : CLOSE_MS);
  }, []);

  const requestClose = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back(); // the popstate listener finishes the close
    } else {
      finishClose();
    }
  }, [finishClose]);

  const open = useCallback((from?: HTMLElement | null) => {
    opener.current = from ?? null;
    window.clearTimeout(timer.current);
    setPhase("open");
    if (window.location.pathname !== PANEL_PATH) {
      window.history.pushState(window.history.state, "", PANEL_PATH);
      pushed.current = true;
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      if (phaseRef.current !== "closed") {
        pushed.current = false;
        finishClose();
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [finishClose]);

  useEffect(() => {
    if (phase === "closed") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [phase, requestClose]);

  const isOpen = phase !== "closed";

  return (
    <UrgentCtx.Provider value={{ isOpen, open }}>
      <div className="usp-page" inert={isOpen}>
        {children}
      </div>
      {isOpen && (
        <UrgentSupportPanel data={data} mode="overlay" state={phase === "closing" ? "closing" : "open"} onClose={requestClose} />
      )}
    </UrgentCtx.Provider>
  );
}
