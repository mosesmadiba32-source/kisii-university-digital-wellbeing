// src/components/modals/parts.tsx
// Small shared pieces: brand row, Google mark, decorative waves, and the "go to another popup" action.
"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { useSiteText } from "@/components/site/SiteText";
import { useSiteModals } from "./SiteModalsProvider";
import { MODAL_PATHS, type ModalKey } from "./paths";


export function Brand({ prefix }: { prefix: string }) {
  const { modals: { brand }, crest } = useSiteText();
  return (
    <div className={`${prefix}-brand`}>
      <Image
        className={`${prefix}-crest`}
        src={crest}
        alt={brand.crestAlt}
        width={496}
        height={455}
        unoptimized
        priority
      />
      <p className={`${prefix}-uni`}>
        <span>{brand.universityLine1}</span>
        <span>{brand.universityLine2}</span>
      </p>
      <span className={`${prefix}-bdiv`} aria-hidden="true" />
      <p className={`${prefix}-product`}>
        <span className="sm-digital">{brand.productWord1}</span>{" "}
        <span className="sm-wellbeing">{brand.productWord2}</span>
      </p>
    </div>
  );
}

/** Opens another popup (overlay mode) or links to its page (page mode). */
export function GoTo({ to, mode, className, children }: { to: ModalKey; mode: "overlay" | "page"; className: string; children: ReactNode }) {
  const ctx = useSiteModals();
  if (mode === "overlay" && ctx) {
    return (
      <button type="button" className={className} onClick={() => ctx.open(to)}>
        {children}
      </button>
    );
  }
  return (
    <Link href={MODAL_PATHS[to]} className={className}>
      {children}
    </Link>
  );
}

export function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** Purple wave used along the bottom of Sign In and the top-right of the other headers. */
export function Wave({ className, variant }: { className: string; variant: "bottom" | "top" }) {
  if (variant === "bottom") {
    return (
      <svg className={className} viewBox="0 0 606 90" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="smWaveA" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7A1CF8" />
            <stop offset="0.5" stopColor="#941CF8" />
            <stop offset="1" stopColor="#C04CF8" />
          </linearGradient>
        </defs>
        <path d="M0 24 C120 10 240 30 360 40 C470 50 540 34 606 20 L606 90 L0 90 Z" fill="#F4E4FC" />
        <path d="M0 52 C140 40 280 60 400 66 C500 71 560 62 606 52 L606 90 L0 90 Z" fill="url(#smWaveA)" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 700 125" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="smWaveB" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6420F8" stopOpacity="0.15" />
          <stop offset="0.45" stopColor="#6420F8" stopOpacity="0.85" />
          <stop offset="1" stopColor="#9C2CFC" />
        </linearGradient>
        <linearGradient id="smWaveC" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0014C0" stopOpacity="0" />
          <stop offset="0.5" stopColor="#0014C0" />
          <stop offset="1" stopColor="#2A1AD8" />
        </linearGradient>
      </defs>
      <path d="M0 125 C180 120 330 95 470 70 C560 54 640 30 700 0 L700 125 Z" fill="url(#smWaveB)" opacity="0.55" />
      <path d="M120 125 C300 118 430 104 540 88 C610 78 660 70 700 64 L700 125 Z" fill="url(#smWaveC)" />
    </svg>
  );
}
