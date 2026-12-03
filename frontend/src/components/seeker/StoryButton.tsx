// src/components/seeker/StoryButton.tsx — "Watch Our Story": plays the admin's video in a popup.
// Hidden when the admin has not added a video address.
"use client";

import { useEffect, useRef, useState } from "react";
import { Play, X } from "lucide-react";

export default function StoryButton({ label, url }: { label: string; url: string }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  if (!url) return null;
  const isFile = /\.(mp4|webm)$/i.test(url);
  return (
    <>
      <button type="button" className="sk-btn sk-btn-outline" onClick={() => setOpen(true)}>
        <Play aria-hidden="true" fill="currentColor" />
        {label}
      </button>
      {open && (
        <div className="sk-video" role="dialog" aria-modal="true" aria-label={label}>
          <div className="sk-video-bg" onClick={() => setOpen(false)} />
          <div className="sk-video-box">
            <button ref={closeRef} type="button" className="sk-video-x" onClick={() => setOpen(false)} aria-label="Close"><X /></button>
            {isFile ? <video src={url} controls autoPlay /> : <iframe src={url} title={label} allow="autoplay; encrypted-media; fullscreen" />}
          </div>
        </div>
      )}
    </>
  );
}
