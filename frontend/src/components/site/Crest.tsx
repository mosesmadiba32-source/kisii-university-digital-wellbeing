// src/components/site/Crest.tsx — the university crest set on the admin Settings page (falls back to the original file).
"use client";

import Image from "next/image";
import { useSiteText } from "./SiteText";

export default function Crest({ alt = "", className, priority }: { alt?: string; className?: string; priority?: boolean }) {
  return <Image src={useSiteText().crest} alt={alt} width={496} height={455} unoptimized priority={priority} className={className} />;
}
