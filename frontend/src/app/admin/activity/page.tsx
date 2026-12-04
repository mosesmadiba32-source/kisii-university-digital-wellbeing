// /admin/activity — the activity log: who changed what and when. Read-only.
import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, gte, inArray, isNotNull, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { ACTIVITY_AREAS as AREAS, activityWhere, readActivity } from "@/lib/server/activity";
import { dayTime, fill, nowMs } from "@/lib/format";
import Icon from "@/components/staff/Icon";
import { Checklist, Pager, Panel, PageHead, Pill, StatCard } from "@/components/staff/ui";
import { HBars } from "@/components/staff/charts";

export const instant = false;
export const metadata: Metadata = { title: "Activity log | Admin | Kisii University Digital Wellbeing" };

const A = schema.auditLog;
const PER_PAGE = 10;
type SP = Record<string, string | string[] | undefined>;

export default async function ActivityPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN", "/admin/activity");
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [t, shell, req] = await Promise.all([getContent("admin.activity"), getContent("admin.shell"), getContent("admin.requests")]);
  const f = { who: one("who"), area: one("area"), range: ["7", "30", "90", "all"].includes(one("range")) ? one("range") : "7" };
  const where = activityWhere(f);
  const total = (await db.select({ n: sql<number>`count(*)` }).from(A).where(where).get())?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(Math.max(1, Number(one("page")) || 1), pages);
  const rows = await readActivity(where, PER_PAGE, (page - 1) * PER_PAGE);
  const selected = one("entry") ? (await readActivity(eq(A.id, one("entry")), 1))[0] : undefined;
  const words = t.actions as Record<string, string>;
  const week = gte(A.createdAt, new Date(nowMs() - 7 * 864e5));
  const c = async (w: SQL) => (await db.select({ n: sql<number>`count(*)` }).from(A).where(and(week, isNotNull(A.area), w)).get())?.n ?? 0;
  const byType = (await db.select({ action: A.action, n: sql<number>`count(*)` }).from(A).where(and(week, isNotNull(A.area))).groupBy(A.action).orderBy(sql`count(*) desc`).limit(7).all());
  const people = (await db.select({ id: schema.users.id, name: schema.users.displayName }).from(schema.users).where(inArray(schema.users.role, ["ADMIN", "HELPER"])).all());
  const qs = (extra: Record<string, string>) => `/admin/activity?${new URLSearchParams({ ...(f.who && { who: f.who }), ...(f.area && { area: f.area }), range: f.range, page: String(page), ...extra })}`;
  const who = (r: (typeof rows)[number]) => r.actorName ?? (r.actorRole === "SEEKER" ? t.student : t.system);
  const roleOf = (r: (typeof rows)[number]) => (r.actorRole && r.actorRole !== "SEEKER" ? shell.roles[r.actorRole as "ADMIN"] : "—");

  return (
    <>
      <PageHead icon="clock" title={t.title} subtitle={t.subtitle} />
      <div className="st-cards">
        <StatCard tone="blue" icon="list" value={await c(sql`1=1`)} label={t.cards.week} href="/admin/activity?range=7" link={shell.viewDetails} />
        <StatCard tone="green" icon="pencil" value={await c(inArray(A.area, ["Content", "Urgent help"]))} label={t.cards.content} href="/admin/activity?area=Content" link={shell.viewDetails} />
        <StatCard tone="amber" icon="userPlus" value={await c(inArray(A.action, ["request.assign", "request.reassign"]))} label={t.cards.assigned} href="/admin/activity?area=Requests" link={shell.viewDetails} />
        <StatCard tone="lavender" icon="lock" value={await c(eq(A.action, "student.block"))} label={t.cards.blocked} href="/admin/activity?area=Students" link={shell.viewDetails} />
      </div>

      <form className="st-filters" action="/admin/activity">
        <select name="who" defaultValue={f.who} aria-label={t.allPeople}>
          <option value="">{t.allPeople}</option>
          <option value="system">{t.system}</option>
          {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select name="area" defaultValue={f.area} aria-label={t.allAreas}>
          <option value="">{t.allAreas}</option>
          {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select name="range" defaultValue={f.range} aria-label="Date range">
          {Object.entries(req.ranges).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button type="submit" className="st-btn">{req.apply}</button>
        <Link href="/admin/activity" className="st-btn st-btn-outline">{req.reset}</Link>
        <a href={`/admin/activity/export?${new URLSearchParams({ who: f.who, area: f.area, range: f.range })}`} download className="st-btn st-btn-outline" style={{ marginLeft: "auto" }}><Icon name="download" />{t.export}</a>
      </form>

      <div className="st-grid st-grid-main">
        <Panel icon="list" title={t.listTitle}>
          <div className="st-table-wrap">
            <table className="st-table st-stack">
              <thead><tr><th>{t.columns.time}</th><th>{t.columns.person}</th><th>{t.columns.role}</th><th>{t.columns.action}</th><th>{t.columns.area}</th><th>{t.columns.item}</th><th>{t.columns.details}</th></tr></thead>
              <tbody>
                {rows.length === 0 && <tr className="st-empty-row"><td colSpan={7}>{shell.none}</td></tr>}
                {rows.map((r) => (
                  <tr key={r.id} className={r.id === selected?.id ? "is-selected" : undefined}>
                    <td data-label={t.columns.time} className="nw">{dayTime(r.createdAt)}</td>
                    <td data-label={t.columns.person}>{who(r)}</td>
                    <td data-label={t.columns.role}>{roleOf(r)}</td>
                    <td data-label={t.columns.action}><Pill kind="count">{words[r.action] ?? r.action}</Pill></td>
                    <td data-label={t.columns.area}>{r.area}</td>
                    <td data-label={t.columns.item}>{r.label}</td>
                    <td data-label={t.columns.details}><Link href={qs({ entry: r.id })} className="st-btn st-btn-sm st-btn-blue">{t.view}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} pages={pages} href={(p) => qs({ page: String(p) })} showing={fill(shell.showing, { from: rows.length ? (page - 1) * PER_PAGE + 1 : 0, to: (page - 1) * PER_PAGE + rows.length, total })} />
        </Panel>
        <div className="st-col">
          <Panel icon="info" title={t.detailsTitle}>
            {!selected ? <p className="st-muted">{t.pickOne}</p> : (
              <dl className="st-dl">
                <dt>{t.details.when}</dt><dd>{dayTime(selected.createdAt)}</dd>
                <dt>{t.details.person}</dt><dd>{who(selected)} ({roleOf(selected)})</dd>
                <dt>{t.details.area}</dt><dd>{selected.area} → {selected.label}</dd>
                <dt>{t.details.change}</dt><dd>{words[selected.action] ?? selected.action}</dd>
                {selected.before && <><dt>{t.details.before}</dt><dd className="st-before">{selected.before}</dd></>}
                {selected.after && <><dt>{t.details.after}</dt><dd className="st-after">{selected.after}</dd></>}
              </dl>
            )}
            <p className="st-muted">{t.noMessages}</p>
          </Panel>
          <Panel icon="chart" title={t.chartTitle}>
            {byType.length === 0 ? <p className="st-muted">{shell.none}</p> : <HBars rows={byType.map((b) => ({ label: words[b.action] ?? b.action, value: b.n }))} />}
          </Panel>
        </div>
      </div>

      <Panel icon="shieldCheck" title={t.rulesTitle} tone="lavender"><Checklist items={t.rules} /></Panel>
    </>
  );
}
