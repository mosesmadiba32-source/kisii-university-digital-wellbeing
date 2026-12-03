import Link from "next/link";
import { BookOpen, CalendarDays, HeartPulse, LifeBuoy } from "lucide-react";
import { CARDS, LINKS } from "@/content/landing";
import UrgentLink from "@/components/urgent/UrgentLink";

const ICONS = { HeartPulse, CalendarDays, BookOpen, LifeBuoy } as const;

export default function ServiceCards() {
  return (
    <section className="lp-cards-section" aria-label="Services">
      <ul className="lp-canvas lp-cards">
        {CARDS.map((card) => {
          const Icon = ICONS[card.icon];
          const inner = (
            <>
              <span className="lp-card-icon" aria-hidden="true">
                <Icon size={38} strokeWidth={2.25} />
              </span>
              <div className="lp-card-body">
                <h3 className="lp-card-title">{card.title}</h3>
                <p className="lp-card-text">{card.text}</p>
              </div>
            </>
          );
          return (
            <li key={card.title}>
              {card.href === LINKS.urgentSupport ? (
                <UrgentLink className="lp-card">{inner}</UrgentLink>
              ) : (
                <Link href={card.href} className="lp-card">
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
