// src/components/landing/HeroPhotoPanels.tsx
"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { HERO_MOTION, HERO_PHOTOS } from "@/content/landing";

// Measured from the mockup photo area (1041 x 376 px).
// left / width = panel box inside the photo area.
// clip = the slanted shape inside that box.
const PANELS = [
  { left: "0%",     width: "36.50%", clip: "polygon(31.58% 0, 100% 0, 68.42% 100%, 0 100%)" },
  { left: "24.98%", width: "32.66%", clip: "polygon(35.29% 0, 100% 0, 64.71% 100%, 0 100%)" },
  { left: "46.11%", width: "34.58%", clip: "polygon(33.33% 0, 100% 0, 66.67% 100%, 0 100%)" },
  { left: "69.16%", width: "30.84%", clip: "polygon(37.38% 0, 100% 0, 100% 100%, 0 100%)" },
] as const;

// Divider lines, in the same 1041 x 376 coordinate space.
const DIVIDERS = [
  [120, 0, 0, 376],
  [380, 0, 260, 376],
  [600, 0, 480, 376],
  [840, 0, 720, 376],
] as const;

export default function HeroPhotoPanels() {
  const count = HERO_PHOTOS.length;
  const [offset, setOffset] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!HERO_MOTION.loop || reduced || userPaused || hoverPaused) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setOffset((o) => (o + 1) % count);
      }
    }, HERO_MOTION.holdMs);
    return () => window.clearInterval(id);
  }, [reduced, userPaused, hoverPaused, count]);

  const moving = HERO_MOTION.loop && !reduced;

  return (
    <div
      className="hero-photos"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setHoverPaused(true)}
      onBlur={() => setHoverPaused(false)}
    >
      {PANELS.map((panel, i) => {
        const shown = (i + offset) % count; // panel i shows this photo
        return (
          <div
            key={i}
            className={reduced ? "hero-panel" : "hero-panel hero-panel-enter"}
            style={{
              left: panel.left,
              width: panel.width,
              clipPath: panel.clip,
              animationDelay: `${HERO_MOTION.enterDelayMs + i * HERO_MOTION.enterStaggerMs}ms`,
              animationDuration: `${HERO_MOTION.enterDurationMs}ms`,
            }}
          >
            {HERO_PHOTOS.map((photo, p) => (
              <Image
                key={photo.src}
                src={photo.src}
                alt={p === shown ? photo.alt : ""}
                aria-hidden={p === shown ? undefined : true}
                fill
                unoptimized
                priority={p === i}
                sizes="(min-width: 1280px) 400px, 100vw"
                style={{
                  objectFit: "cover",
                  objectPosition: photo.position,
                  opacity: p === shown ? 1 : 0,
                  transition: `opacity ${HERO_MOTION.fadeMs}ms ease-in-out`,
                }}
              />
            ))}
          </div>
        );
      })}

      <svg className="hero-dividers" viewBox="0 0 1041 376" preserveAspectRatio="none" aria-hidden="true">
        {DIVIDERS.map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke="#ECE8FF" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>

      {moving && (
        <button
          type="button"
          className="hero-pause"
          onClick={() => setUserPaused((v) => !v)}
          aria-label={userPaused ? "Play photo slideshow" : "Pause photo slideshow"}
        >
          {userPaused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
        </button>
      )}
    </div>
  );
}
