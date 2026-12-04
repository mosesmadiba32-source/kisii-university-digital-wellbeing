// src/components/staff/ui.tsx — small building blocks shared by admin and helper pages.
import Link from "next/link";
import Icon from "./Icon";

export function PageHead({ icon, title, subtitle, tone = "navy", right }: { icon: string; title: string; subtitle: string; tone?: "navy" | "red"; right?: React.ReactNode }) {
  return (
    <div className="st-head">
      <div>
        <h1><Icon name={icon} className={`st-head-icon st-tone-${tone}`} />{title}</h1>
        <p>{subtitle}</p>
      </div>
      {right}
    </div>
  );
}

export type Tone = "blue" | "green" | "amber" | "lavender";

export function StatCard({ tone, icon, value, label, href, link, extra }: { tone: Tone; icon: string; value: string | number; label: string; href: string; link: string; extra?: React.ReactNode }) {
  return (
    <Link href={href} className={`st-card st-card-${tone}`}>
      <span className={`st-card-icon st-ci-${tone}`}><Icon name={icon} /></span>
      <span className="st-card-text">
        <strong className={typeof value === "string" && value.length > 6 ? "st-card-word" : undefined}>{value}</strong>
        <span className="st-card-label">{label}{extra}</span>
        <span className="st-card-link">{link} <Icon name="arrow" /></span>
      </span>
    </Link>
  );
}

export function Panel({ icon, title, action, children, className = "", tone = "navy" }: { icon: string; title: string; action?: React.ReactNode; children: React.ReactNode; className?: string; tone?: "navy" | "lavender" }) {
  return (
    <section className={`st-panel st-panel-${tone} ${className}`}>
      <header><h2><Icon name={icon} />{title}</h2>{action}</header>
      <div className="st-panel-body">{children}</div>
    </section>
  );
}

export function Pill({ kind, children }: { kind: string; children: React.ReactNode }) {
  return <span className={`st-pill st-pill-${kind.toLowerCase()}`}>{children}</span>;
}

export function Pager({ page, pages, href, showing }: { page: number; pages: number; href: (p: number) => string; showing: string }) {
  const list = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 2);
  return (
    <div className="st-pager">
      <span>{showing}</span>
      {pages > 1 && (
        <nav aria-label="Pages">
          {list.map((p, i) => (
            <span key={p} className="st-pager-item">
              {i > 0 && list[i - 1] !== p - 1 && <span className="st-pager-gap">…</span>}
              <Link href={href(p)} className={p === page ? "is-current" : undefined} aria-current={p === page ? "page" : undefined}>{p}</Link>
            </span>
          ))}
          {page < pages && <Link href={href(page + 1)} aria-label="Next page">›</Link>}
        </nav>
      )}
    </div>
  );
}

export function Checklist({ items }: { items: string[] }) {
  return <ul className="st-check">{items.map((t) => <li key={t}><Icon name="checkCircle" />{t}</li>)}</ul>;
}

export function Flash({ text, kind = "ok" }: { text?: string | null; kind?: "ok" | "error" }) {
  if (!text) return null;
  return <p className={`st-flash st-flash-${kind}`} role={kind === "error" ? "alert" : "status"}>{text}</p>;
}

/** Activity rows for the "Recent Activity" panels. */
export function ActivityList({ rows, empty, strip = false }: { rows: { id: string; icon: string; tone: string; text: string; when: string }[]; empty: string; strip?: boolean }) {
  if (rows.length === 0) return <p className="st-muted">{empty}</p>;
  return (
    <ul className={strip ? "st-acts st-acts-strip" : "st-acts"}>
      {rows.map((r) => (
        <li key={r.id}><Icon name={r.icon} className={`st-tone-${r.tone}`} /><span>{r.text}</span><time>{r.when}</time></li>
      ))}
    </ul>
  );
}
