// /admin/requests — all requests with filters; assign or reassign a helper. Admins never see message text.
/* eslint-disable @next/next/no-img-element -- small uploaded photos served by /media; next/image adds nothing here */
import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, gte, inArray, isNull, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { REQUEST_KINDS, REQUEST_STATUSES } from "@/db/schema";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { openCountsByHelper } from "@/lib/server/requests";
import { recentActivity } from "@/lib/server/activity";
import { ACTIVE, count, startOfMonth, waitingWhere } from "@/lib/server/stats";
import { staffNames } from "@/lib/server/staff";
import { dayTime, fill, refCode, nowMs } from "@/lib/format";
import Icon from "@/components/staff/Icon";
import { ActivityList, Flash, Pager, Panel, PageHead, Pill, StatCard } from "@/components/staff/ui";
import { assignRequest } from "../actions";

export const instant = false;
export const metadata: Metadata = { title: "Requests | Admin | Kisii University Digital Wellbeing" };

const R = schema.supportRequests;
const PER_PAGE = 10;
type SP = Record<string, string | string[] | undefined>;

export default async function RequestsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN", "/admin/requests");
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [t, shell, book, dash] = await Promise.all([getContent("admin.requests"), getContent("admin.shell"), getContent("seeker.book"), getContent("admin.dashboard")]);

  const status = one("status");
  const kind = one("kind");
  const helper = one("helper");
  const range = ["7", "30", "90", "all"].includes(one("range")) ? one("range") : "30";
  const ref = Number(one("ref")) || 0;
  const page = Math.max(1, Number(one("page")) || 1);

  const where: SQL[] = [];
  if (ref) where.push(eq(R.refNo, ref));
  else {
    if (status === "active") where.push(ACTIVE);
    else if (status === "waiting") where.push(waitingWhere()!);
    else if ((REQUEST_STATUSES as readonly string[]).includes(status)) where.push(eq(R.status, status as (typeof REQUEST_STATUSES)[number]));
    if ((REQUEST_KINDS as readonly string[]).includes(kind)) where.push(eq(R.kind, kind as (typeof REQUEST_KINDS)[number]));
    if (helper === "none") where.push(isNull(R.helperId));
    else if (helper) where.push(eq(R.helperId, helper));
    if (range !== "all") where.push(gte(R.createdAt, new Date(nowMs() - Number(range) * 24 * 60 * 60 * 1000)));
  }
  const cond = where.length ? and(...where) : undefined;
  const total = (await db.select({ n: sql<number>`count(*)` }).from(R).where(cond).get())?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const rows = (await db.select().from(R).where(cond).orderBy(desc(R.createdAt)).limit(PER_PAGE).offset((Math.min(page, pages) - 1) * PER_PAGE).all());

  const names = await staffNames();
  const openBy = await openCountsByHelper();
  const helpers = (await db.select().from(schema.users).where(eq(schema.users.role, "HELPER")).all());
  const onDuty = helpers.filter((h) => h.availability === "ON_DUTY").sort((a, b) => (openBy.get(a.id) ?? 0) - (openBy.get(b.id) ?? 0));
  const assignId = one("assign");
  const assigning = assignId ? (await db.select().from(R).where(eq(R.id, assignId)).get()) : undefined;
  const activity = await recentActivity(["Requests"], 4);

  const qs = (p: Record<string, string>) => {
    const u = new URLSearchParams({ ...(status && { status }), ...(kind && { kind }), ...(helper && { helper }), range, ...p });
    return `/admin/requests?${u}`;
  };
  const okText = one("ok") === "assigned" ? shell.saved : "";
  const order = ["ON_DUTY", "ON_BREAK", "OFFLINE"] as const;

  return (
    <>
      <PageHead icon="mail" title={t.title} subtitle={t.subtitle} />
      <Flash text={okText} />
      <Flash text={one("err")} kind="error" />

      <div className="st-cards">
        <StatCard tone="blue" icon="file" value={await count(ACTIVE)} label={t.cards.open} href="/admin/requests?status=active&range=all" link={shell.viewAll} />
        <StatCard tone="amber" icon="clock" value={await count(waitingWhere())} label={t.cards.waiting} href="/admin/requests?status=waiting&range=all" link={shell.viewAll} />
        <StatCard tone="green" icon="check" value={await count(inArray(R.status, ["ASSIGNED", "IN_PROGRESS"]))} label={t.cards.assigned} href="/admin/requests?status=ASSIGNED&range=all" link={shell.viewAll} />
        <StatCard tone="lavender" icon="checkCircle" value={await count(and(eq(R.status, "CLOSED"), gte(R.closedAt, startOfMonth())))} label={t.cards.closed} href="/admin/requests?status=CLOSED&range=30" link={shell.viewDetails} />
      </div>

      <div className="st-grid st-grid-main">
        <div className="st-col">
          <form className="st-filters" action="/admin/requests">
            <span>{t.filterBy}</span>
            <select name="status" defaultValue={status} aria-label={t.allStatuses}>
              <option value="">{t.allStatuses}</option>
              {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{shell.statuses[s]}</option>)}
            </select>
            <select name="kind" defaultValue={kind} aria-label={t.allTypes}>
              <option value="">{t.allTypes}</option>
              {REQUEST_KINDS.map((k) => <option key={k} value={k}>{book.kinds[k]}</option>)}
            </select>
            <select name="helper" defaultValue={helper} aria-label={t.allHelpers}>
              <option value="">{t.allHelpers}</option>
              <option value="none">— {shell.statuses.OPEN}</option>
              {helpers.map((h) => <option key={h.id} value={h.id}>{h.displayName}</option>)}
            </select>
            <select name="range" defaultValue={range} aria-label="Date range">
              {Object.entries(t.ranges).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button type="submit" className="st-btn">{t.apply}</button>
            <Link href="/admin/requests" className="st-btn st-btn-outline"><Icon name="clock" />{t.reset}</Link>
          </form>

          <Panel icon="mail" title={t.title}>
            <div className="st-table-wrap">
              <table className="st-table st-stack">
                <thead><tr><th>{t.columns.ref}</th><th>{t.columns.type}</th><th>{t.columns.date}</th><th>{t.columns.status}</th><th>{t.columns.helper}</th><th>{t.columns.actions}</th></tr></thead>
                <tbody>
                  {rows.length === 0 && <tr className="st-empty-row"><td colSpan={6}>{t.empty}</td></tr>}
                  {rows.map((r) => (
                    <tr key={r.id} className={r.id === assignId ? "is-selected" : undefined}>
                      <td data-label={t.columns.ref} className="nw">{refCode(shell.refPrefix, r.refNo, r.createdAt)}</td>
                      <td data-label={t.columns.type}>{r.kind === "URGENT_CALLBACK" ? <Pill kind="urgent">{book.kinds[r.kind]}</Pill> : book.kinds[r.kind]}</td>
                      <td data-label={t.columns.date} className="nw">{dayTime(r.createdAt)}</td>
                      <td data-label={t.columns.status}><Pill kind={r.status}>{shell.statuses[r.status]}</Pill></td>
                      <td data-label={t.columns.helper}>{r.helperId ? names.get(r.helperId)?.name ?? "—" : "—"}</td>
                      <td data-label={t.columns.actions}>
                        {r.status === "CLOSED" || r.status === "CANCELLED" ? "—" : (
                          <Link href={qs({ assign: r.id, page: String(page) })} className={`st-btn st-btn-sm ${r.helperId ? "st-btn-outline" : ""}`}>{r.helperId ? t.reassign : t.assign}</Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={Math.min(page, pages)} pages={pages} href={(p) => qs({ page: String(p) })}
              showing={fill(shell.showing, { from: total ? (Math.min(page, pages) - 1) * PER_PAGE + 1 : 0, to: Math.min(total, Math.min(page, pages) * PER_PAGE), total })} />
          </Panel>
        </div>

        <div className="st-col">
          {assigning && assigning.status !== "CLOSED" && assigning.status !== "CANCELLED" ? (
            <Panel icon="userPlus" title={fill(t.assignTitle, { ref: refCode(shell.refPrefix, assigning.refNo, assigning.createdAt) })}>
              <dl className="st-dl">
                <dt>{t.columns.type}</dt><dd>{book.kinds[assigning.kind]}</dd>
                <dt>{t.columns.mode}</dt><dd>{book.modes[assigning.mode]}</dd>
                <dt>{book.timeLabel}</dt><dd>{assigning.preferredTime}</dd>
                <dt>{t.columns.helper}</dt><dd>{assigning.helperId ? names.get(assigning.helperId)?.name : "—"}</dd>
              </dl>
              <form action={assignRequest} className="st-form">
                <input type="hidden" name="requestId" value={assigning.id} />
                <label className="st-field stack">{t.chooseHelper}
                  <select name="helperId" required defaultValue="">
                    <option value="" disabled>{t.chooseHelper}</option>
                    {order.map((a) => {
                      const group = helpers.filter((h) => h.availability === a);
                      return group.length ? (
                        <optgroup key={a} label={shell.availability[a]}>
                          {group.map((h) => <option key={h.id} value={h.id} disabled={h.id === assigning.helperId}>{h.displayName} · {h.helperType ? shell.helperTypes[h.helperType] : ""} · {fill(dash.openCount, { n: openBy.get(h.id) ?? 0 })}</option>)}
                        </optgroup>
                      ) : null;
                    })}
                  </select>
                </label>
                <p className="st-muted">{t.assignHint}</p>
                <div className="st-form-actions">
                  <button type="submit" className="st-btn"><Icon name="userPlus" />{t.assignButton}</button>
                  <Link href={qs({ page: String(page) })} className="st-btn st-btn-outline">{shell.cancel}</Link>
                </div>
              </form>
            </Panel>
          ) : null}

          <Panel icon="users" title={dash.helpersTitle} action={<Link href="/admin/helpers" className="st-btn st-btn-sm">{fill(dash.viewAllHelpers, { n: helpers.length })} <Icon name="arrow" /></Link>}>
            {onDuty.length === 0 ? <p className="st-muted">{dash.noHelpersOnDuty}</p> : (
              <ul className="st-people">
                {onDuty.slice(0, 5).map((h) => (
                  <li key={h.id}>
                    {h.photoUrl ? <img src={h.photoUrl} alt="" /> : <span className="st-face-empty">{(h.displayName ?? "?").charAt(0)}</span>}
                    <div><strong>{h.displayName}</strong><span>{h.helperType ? shell.helperTypes[h.helperType] : ""}</span></div>
                    <Pill kind="count">{fill(dash.openCount, { n: openBy.get(h.id) ?? 0 })}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel icon="zap" title={dash.shortcutsTitle}>
            <nav className="st-shortcuts">{dash.shortcuts.map((s) => <Link key={s.label} href={s.href}><Icon name={s.icon} />{s.label}</Link>)}</nav>
          </Panel>
        </div>
      </div>

      <Panel icon="pulse" title={dash.activityTitle} action={<Link href="/admin/activity?area=Requests" className="st-link">{shell.viewAll} <Icon name="arrow" /></Link>}>
        <ActivityList rows={activity} empty={shell.none} strip />
      </Panel>
    </>
  );
}
