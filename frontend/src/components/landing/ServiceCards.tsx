import Link from "next/link";
import { BookOpen, CalendarDays, HeartPulse, LifeBuoy } from "lucide-react";
import { CARDS } from "@/content/landing";

const ICONS = { HeartPulse, CalendarDays, BookOpen, LifeBuoy } as const;

export default function ServiceCards() {
  return (
    <section className="lp-cards-section" aria-label="Services">
      <ul className="lp-canvas lp-cards">
        {CARDS.map((card) => {
          const Icon = ICONS[card.icon];
          return (
            <li key={card.title}>
              <Link href={card.href} className="lp-card">
                <span className="lp-card-icon" aria-hidden="true">
                  <Icon size={38} strokeWidth={2.25} />
                </span>
                <div className="lp-card-body">
                  <h3 className="lp-card-title">{card.title}</h3>
                  <p className="lp-card-text">{card.text}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
