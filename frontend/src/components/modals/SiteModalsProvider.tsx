// src/components/modals/SiteModalsProvider.tsx
// Opens one of the five site popups (Sign In, Getting Started, Terms, Privacy, About) over the page.
// Only one popup is open at a time. The address bar shows the popup's own page while it is open.
"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import SiteModal from "./SiteModal";
import { MODAL_PATHS, type ModalKey } from "./paths";

type Phase = "closed" | "open" | "closing";
type Ctx = { current: ModalKey | null; open: (key: ModalKey, from?: HTMLElement | null) => void; close: () => void };

const ModalCtx = createContext<Ctx | null>(null);
export const useSiteModals = () => useContext(ModalCtx);

const CLOSE_MS = 200;

export default function SiteModalsProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<ModalKey | null>(null);
  const [phase, setPhase] = useState<Phase>("closed");
  const phaseRef = useRef<Phase>("closed");
  const opener = useRef<HTMLElement | null>(null);
  const pushed = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const was = phaseRef.current;
    phaseRef.current = phase;
    if (phase === "closed" && was !== "closed") opener.current?.focus();
  }, [phase]);

  const finishClose = useCallback(() => {
    if (phaseRef.current === "closed") return;
    setPhase("closing");
    window.clearTimeout(timer.current);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = window.setTimeout(() => {
      setPhase("closed");
      setCurrent(null);
    }, reduced ? 0 : CLOSE_MS);
  }, []);

  const close = useCallback(() => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      finishClose();
    }
  }, [finishClose]);

  const open = useCallback((key: ModalKey, from?: HTMLElement | null) => {
    window.clearTimeout(timer.current);
    const switching = phaseRef.current !== "closed";
    if (!switching) opener.current = from ?? null;
    setCurrent(key);
    setPhase("open");
    const path = MODAL_PATHS[key];
    if (window.location.pathname !== path) {
      if (switching && pushed.current) {
        window.history.replaceState(window.history.state, "", path);
      } else {
        window.history.pushState(window.history.state, "", path);
        pushed.current = true;
      }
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
      if (e.key === "Escape") close();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [phase, close]);

  const isOpen = phase !== "closed";

  return (
    <ModalCtx.Provider value={{ current: isOpen ? current : null, open, close }}>
      <div className="sm-page" inert={isOpen}>
        {children}
      </div>
      {isOpen && current && (
        <SiteModal which={current} mode="overlay" state={phase === "closing" ? "closing" : "open"} onClose={close} />
      )}
    </ModalCtx.Provider>
  );
}
