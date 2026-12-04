// src/components/landing/HeroPhotoPanels.tsx
// Hero slideshow: ONE photo fills the whole photo area at a time.
"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useSiteText } from "@/components/site/SiteText";

export default function HeroPhotoPanels() {
  const { photos: HERO_PHOTOS, motion: HERO_MOTION } = useSiteText().landing;
  const count = HERO_PHOTOS.length;
  const [slide, setSlide] = useState<{ current: number; previous: number | null }>({
    current: 0,
    previous: null,
  });
  const { current, previous } = slide;
  const [reduced, setReduced] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);

  // Read the reduced-motion setting after hydration (server and first client render match).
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
      if (document.visibilityState !== "visible") return;
      setSlide((s) => ({ previous: s.current, current: (s.current + 1) % count }));
    }, HERO_MOTION.holdMs + HERO_MOTION.fadeMs);
    return () => window.clearInterval(id);
  }, [reduced, userPaused, hoverPaused, count, HERO_MOTION.loop, HERO_MOTION.holdMs, HERO_MOTION.fadeMs]);

  const moving = HERO_MOTION.loop && !reduced;

  return (
    <div
      className="hero-photos"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setHoverPaused(true)}
      onBlur={() => setHoverPaused(false)}
    >
      <div className="hero-frame">
        {HERO_PHOTOS.map((photo, i) => {
          const isCurrent = i === current;
          const isPrevious = i === previous && !isCurrent;
          const isFirstLoad = isCurrent && previous === null;
          const className = isCurrent
            ? isFirstLoad
              ? "hero-slide is-current is-first"
              : "hero-slide is-current"
            : isPrevious
              ? "hero-slide is-previous"
              : "hero-slide";
          return (
            <div
              key={`${i}-${photo.src}`}
              className={className}
              style={{
                inset: photo.inset,
                animationDuration: `${isFirstLoad ? HERO_MOTION.firstFadeMs : HERO_MOTION.fadeMs}ms`,
              }}
              aria-hidden={isCurrent ? undefined : true}
            >
              <Image
                src={photo.src}
                alt={isCurrent ? photo.alt : ""}
                fill
                unoptimized
                priority={i === 0}
                loading={i === 0 ? undefined : "eager"}
                sizes="(min-width: 1280px) 1041px, 100vw"
                style={{ objectFit: "cover", objectPosition: photo.position }}
              />
            </div>
          );
        })}
      </div>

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
