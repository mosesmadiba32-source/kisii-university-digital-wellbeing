// src/components/seeker/Footers.tsx — BigFooter (Home) and SmallFooter (all other student pages).
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Heart, Mail, MapPin, Phone, Send, Zap } from "lucide-react";
import SubscribeForm from "./SubscribeForm";

type F = {
  contactTitle: string; email: string; phone: string; location: string; quickLinksTitle: string;
  quickLinks: { label: string; href: string }[]; updatesTitle: string; updatesText: string; updatesPlaceholder: string;
  updatesButton: string; updatesConsent: string; updatesThanks: string; updatesEnabled: boolean; copyright: string;
  bottomLinks: { label: string; href: string }[]; tagline: string; script: string;
};

function Crest({ className }: { className: string }) {
  return (
    <div className={className}>
      <Image src="/brand/kisii-university-crest.png" alt="Kisii University crest" width={496} height={455} unoptimized />
      <p>
        <span>KISII</span>
        <span>UNIVERSITY</span>
      </p>
    </div>
  );
}

export function BigFooter({ f }: { f: F }) {
  return (
    <footer className="sk-bigfoot">
      <svg className="sk-foot-wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40 C320 0 640 50 960 24 C1180 6 1320 18 1440 30 L1440 60 L0 60 Z" fill="#2A1AD8" />
      </svg>
      <div className="sk-bigfoot-in">
        <Crest className="sk-foot-brand" />
        <div className="sk-foot-col">
          <h2><Mail aria-hidden="true" />{f.contactTitle}</h2>
          {f.email && <a href={`mailto:${f.email}`}><Mail aria-hidden="true" />{f.email}</a>}
          {f.phone && <a href={`tel:${f.phone.replace(/[^\d+]/g, "")}`}><Phone aria-hidden="true" fill="currentColor" />{f.phone}</a>}
          {f.location && <p><MapPin aria-hidden="true" fill="currentColor" stroke="#000A60" />{f.location}</p>}
        </div>
        <div className="sk-foot-col">
          <h2><Zap aria-hidden="true" fill="currentColor" />{f.quickLinksTitle}</h2>
          {f.quickLinks.map((l) => (
            <Link key={l.href} href={l.href} className="sk-foot-link"><ChevronRight aria-hidden="true" />{l.label}</Link>
          ))}
        </div>
        {f.updatesEnabled && (
          <div className="sk-foot-col sk-foot-updates">
            <h2><Send aria-hidden="true" fill="currentColor" />{f.updatesTitle}</h2>
            <p>{f.updatesText}</p>
            <SubscribeForm placeholder={f.updatesPlaceholder} button={f.updatesButton} consent={f.updatesConsent} thanks={f.updatesThanks} />
          </div>
        )}
      </div>
      <div className="sk-foot-bottom">
        <p>{f.copyright}</p>
        <nav aria-label="Legal">
          {f.bottomLinks.map((l, i) => (
            <span key={l.href}>
              {i > 0 && <span className="sk-sep" aria-hidden="true">|</span>}
              <Link href={l.href}>{l.label}</Link>
            </span>
          ))}
          <span className="sk-sep" aria-hidden="true">|</span>
          <span className="sk-tag"><Heart aria-hidden="true" fill="#F2163C" stroke="#F2163C" />{f.tagline}</span>
        </nav>
      </div>
    </footer>
  );
}

export function SmallFooter({ f }: { f: F }) {
  return (
    <footer className="sk-smallfoot">
      <svg className="sk-foot-wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40 C320 0 640 50 960 24 C1180 6 1320 18 1440 30 L1440 60 L0 60 Z" fill="#2A1AD8" />
      </svg>
      <div className="sk-smallfoot-in">
        <Crest className="sk-foot-brand" />
        <span className="sk-foot-div" aria-hidden="true" />
        <p className="sk-script">
          {f.script}
          <Heart aria-hidden="true" />
        </p>
      </div>
    </footer>
  );
}
