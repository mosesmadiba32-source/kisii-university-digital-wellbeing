// src/components/modals/ModalLink.tsx
// A link that opens a site popup. Inside an open popup it switches to the other popup.
// Without JavaScript (or on the popup's own page) it is a normal link to that page.
"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSiteModals } from "./SiteModalsProvider";
import { MODAL_PATHS, type ModalKey } from "./paths";

export default function ModalLink({
  to,
  className,
  children,
  ariaLabel,
}: {
  to: ModalKey;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
}) {
  const ctx = useSiteModals();
  return (
    <Link
      href={MODAL_PATHS[to]}
      className={className}
      aria-label={ariaLabel}
      aria-haspopup="dialog"
      onClick={(e) => {
        if (!ctx) return;
        e.preventDefault();
        ctx.open(to, e.currentTarget);
      }}
    >
      {children}
    </Link>
  );
}
