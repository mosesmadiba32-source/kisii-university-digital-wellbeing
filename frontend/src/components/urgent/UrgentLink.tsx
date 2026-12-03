// src/components/urgent/UrgentLink.tsx
// A link to /urgent-support that opens the panel instead of navigating (falls back to the page without JavaScript).
"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useUrgentSupport } from "./UrgentSupportProvider";

export default function UrgentLink({
  className,
  hiddenWhenOpen = false,
  children,
}: {
  className: string;
  hiddenWhenOpen?: boolean;
  children: ReactNode;
}) {
  const ctx = useUrgentSupport();
  const hidden = hiddenWhenOpen && ctx?.isOpen;
  return (
    <Link
      href="/urgent-support"
      className={hidden ? `${className} is-hidden` : className}
      aria-haspopup="dialog"
      onClick={(e) => {
        if (!ctx) return;
        e.preventDefault();
        ctx.open(e.currentTarget);
      }}
    >
      {children}
    </Link>
  );
}
