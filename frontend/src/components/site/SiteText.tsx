// src/components/site/SiteText.tsx — gives browser-side parts of the landing page and the popups their text
// (content keys "site.landing" and "site.modals", edited on the admin Content page).
"use client";

import { createContext, useContext } from "react";
import type siteSeed from "@/content/site-seed.json";

export type SiteText = { landing: (typeof siteSeed)["site.landing"]; modals: (typeof siteSeed)["site.modals"]; crest: string };

const Ctx = createContext<SiteText | null>(null);

export function SiteTextProvider({ value, children }: { value: SiteText; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSiteText(): SiteText {
  const v = useContext(Ctx);
  if (!v) throw new Error("SiteTextProvider is missing (it is added in src/app/layout.tsx)");
  return v;
}
