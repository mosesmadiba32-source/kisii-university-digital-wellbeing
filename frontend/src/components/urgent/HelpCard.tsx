// src/components/urgent/HelpCard.tsx
import Link from "next/link";
import { Phone } from "lucide-react";
import { telDigits, type HelpContact } from "@/lib/urgent-support";
import { ICONS, STYLES } from "./icons";

export default function HelpCard({ contact: c }: { contact: HelpContact }) {
  const Icon = ICONS[c.iconKey];
  const style = STYLES[c.iconStyle];
  const external = c.actionType === "LINK" && c.href.startsWith("https://");

  return (
    <article className="usp-card">
      <div className="usp-card-top">
        <span className="usp-card-icon" data-style={c.iconStyle} style={{ background: style.bg, color: style.color }} aria-hidden="true">
          <Icon fill={style.fill ? "currentColor" : "none"} />
        </span>
        <div className="usp-card-text">
          <h4 className="usp-card-title">{c.title}</h4>
          <p className="usp-card-desc">{c.description}</p>
        </div>
      </div>
      {c.actionType === "CALL" ? (
        <a href={`tel:${telDigits(c.phone)}`} className="usp-card-btn">
          <Phone aria-hidden="true" fill="currentColor" />
          {c.buttonLabel}
        </a>
      ) : external ? (
        <a href={c.href} className="usp-card-btn" target="_blank" rel="noopener noreferrer">
          <Phone aria-hidden="true" fill="currentColor" />
          {c.buttonLabel}
        </a>
      ) : (
        <Link href={c.href} className="usp-card-btn">
          <Phone aria-hidden="true" fill="currentColor" />
          {c.buttonLabel}
        </Link>
      )}
    </article>
  );
}
