// /helper — helper dashboard: my status, my numbers, my requests, upcoming sessions, urgent numbers.
import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { AVAILABILITY } from "@/db/schema";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { getUrgentSupport } from "@/lib/server/urgent";
import { startOfMonth, waitingForReply } from "@/lib/server/stats";
import { ago, dayTime, greetingKey, longDay, refCode } from "@/lib/format";
import Icon from "@/components/staff/Icon";
import { Panel, Pill, StatCard } from "@/components/staff/ui";
import { setAvailability } from "./actions";

export const instant = false;
export const metadata: Metadata = { title: "Helper Dashboard | Kisii University Digital Wellbeing" };

const R = schema.supportRequests;
const M = schema.requestMessages;

export default async function HelperDashboard() {
  const me = await requireRole("HELPER", "/helper");
  const [t, shell, book] = await Promise.all([getContent("helper.dashboard"), getContent("admin.shell"), getContent("seeker.book")]);
  const self = (await db.select().from(schema.users).where(eq(schema.users.id, me.id)).get())!;
  const n = async (w: ReturnType<typeof and>) => (await db.select({ n: sql<number>`count(*)` }).from(R).where(w).get())?.n ?? 0;
  const assigned = await n(and(eq(R.helperId, me.id), eq(R.status, "ASSIGNED")));
  const active = await n(and(eq(R.helperId, me.id), eq(R.status, "IN_PROGRESS")));
  const closed = await n(and(eq(R.helperId, me.id), eq(R.status, "CLOSED"), gte(R.closedAt, startOfMonth())));
  const reply = await waitingForReply(me.id);
  const lastMsg = sql<number | null>`(select max(${M.createdAt}) from ${M} where ${M.requestId} = ${R.id})`;
  const rows = (await db.select({ r: R, last: lastMsg }).from(R).where(and(eq(R.helperId, me.id), inArray(R.status, ["ASSIGNED", "IN_PROGRESS"]))).orderBy(desc(R.updatedAt)).limit(8).all());
  const sessions = (await db.select().from(R).where(and(eq(R.helperId, me.id), isNotNull(R.sessionAt), gte(R.sessionAt, new Date()), inArray(R.status, ["ASSIGNED", "IN_PROGRESS"]))).orderBy(R.sessionAt).limit(5).all());
  const urgent = await getUrgentSupport();
  const now = new Date();

  return (
    <>
      <div className="st-head">
        <h1 style={{ flexWrap: "wrap" }}>
          {t.greeting[greetingKey(now) as keyof typeof t.greeting]}, {self.displayName}
          <span className="st-head-date"><Icon name="calendar" />{longDay(now)}</span>
        </h1>
      </div>

      <div className="st-cards">
        <StatCard tone={assigned ? "amber" : "blue"} icon="file" value={assigned} label={t.cards.assigned} href="/helper/requests" link={shell.viewDetails} />
        <StatCard tone="green" icon="message" value={active} label={t.cards.active} href="/helper/requests" link={shell.viewDetails} />
        <StatCard tone={reply ? "amber" : "blue"} icon="clock" value={reply} label={t.cards.reply} href="/helper/requests" link={shell.viewDetails} />
        <StatCard tone="lavender" icon="checkCircle" value={closed} label={t.cards.closed} href="/helper/requests?tab=closed" link={shell.viewDetails} />
      </div>

      <div className="st-grid st-grid-main">
        <div className="st-col">
          <Panel icon="mail" title={t.queueTitle} action={<Link href="/helper/requests" className="st-link">{shell.viewAll} <Icon name="arrow" /></Link>}>
            <div className="st-table-wrap">
              <table className="st-table st-stack">
                <thead><tr><th>{t.columns.ref}</th><th>{t.columns.type}</th><th>{t.columns.mode}</th><th>{t.columns.received}</th><th>{t.columns.status}</th><th>{t.columns.last}</th><th>{t.columns.action}</th></tr></thead>
                <tbody>
                  {rows.length === 0 && <tr className="st-empty-row"><td colSpan={7}>{t.empty}</td></tr>}
                  {rows.map(({ r, last }) => (
                    <tr key={r.id}>
                      <td data-label={t.columns.ref} className="nw">{refCode(shell.refPrefix, r.refNo, r.createdAt)}</td>
                      <td data-label={t.columns.type}>{r.kind === "URGENT_CALLBACK" ? <Pill kind="urgent">{book.kinds[r.kind]}</Pill> : book.kinds[r.kind]}</td>
                      <td data-label={t.columns.mode}>{book.modes[r.mode]}</td>
                      <td data-label={t.columns.received} className="nw">{dayTime(r.createdAt)}</td>
                      <td data-label={t.columns.status}><Pill kind={r.status}>{shell.statuses[r.status]}</Pill></td>
                      <td data-label={t.columns.last} className="nw">{last ? ago(new Date(last)) : "—"}</td>
                      <td data-label={t.columns.action}><Link href={`/helper/requests/${r.id}`} className="st-btn st-btn-sm">{t.open}</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <Panel icon="calendar" title={t.sessionsTitle}>
            {sessions.length === 0 ? <p className="st-muted">{t.noSessions}</p> : (
              <ul className="st-acts">{sessions.map((s) => (
                <li key={s.id}><Icon name="calendar" className="st-tone-purple" /><span><Link href={`/helper/requests/${s.id}`} className="st-link">{refCode(shell.refPrefix, s.refNo, s.createdAt)}</Link> · {s.sessionNote}</span><time>{dayTime(s.sessionAt!)}</time></li>
              ))}</ul>
            )}
          </Panel>
        </div>

        <div className="st-col">
          <Panel icon="pulse" title={t.statusTitle}>
            <form action={setAvailability} className="st-status-choice">
              {AVAILABILITY.map((a) => (
                <button key={a} type="submit" name="availability" value={a} className={self.availability === a ? "is-on" : undefined} aria-pressed={self.availability === a}>
                  <Pill kind={a}>{shell.availability[a]}</Pill>
                </button>
              ))}
            </form>
            <p className="st-muted">{t.statusHint}</p>
          </Panel>
          <Panel icon="phone" title={t.urgentTitle}>
            <ul className="st-acts">
              {urgent.settings.emergencyButtons.map((b) => <li key={b.phone}><Icon name="alert" className="st-tone-red" /><span>{b.label}</span><a className="st-link" href={`tel:${b.phone}`}>{b.phone}</a></li>)}
              {urgent.contacts.map((c) => <li key={c.id}><Icon name="phone" className="st-tone-blue" /><span>{c.title.replace(/\n/g, " ")}</span>{c.actionType === "CALL" ? <a className="st-link" href={`tel:${c.phone}`}>{c.phone}</a> : <a className="st-link" href={c.href}>{c.buttonLabel}</a>}</li>)}
            </ul>
            <p className="st-muted">{t.urgentNote}</p>
          </Panel>
          <Panel icon="shieldCheck" title={t.guidelinesTitle} tone="lavender">
            <p>{t.guidelinesText}</p>
            <Link href="/helper/guidelines" className="st-link">{t.guidelinesLink} <Icon name="arrow" /></Link>
          </Panel>
        </div>
      </div>
    </>
  );
}
