// /admin/subscribers — "Stay Updated" sign-ups: list, remove, export, send an update by email.
import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, gte, like, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { readActivity, recentActivity } from "@/lib/server/activity";
import { startOfMonth, weeklyCounts } from "@/lib/server/stats";
import { mailEnabled } from "@/lib/server/mail";
import { day, dayShort, fill } from "@/lib/format";
import Icon from "@/components/staff/Icon";
import ConfirmButton from "@/components/ui/ConfirmButton";
import { ActivityList, Flash, Pager, Panel, PageHead, Pill, StatCard } from "@/components/staff/ui";
import { BarChart } from "@/components/staff/charts";
import { removeSubscriber, sendSubscriberUpdate } from "../actions";

export const instant = false;
export const metadata: Metadata = { title: "Subscribers | Admin | Kisii University Digital Wellbeing" };

const PER_PAGE = 8;
const S = schema.subscribers;
type SP = Record<string, string | string[] | undefined>;

export default async function SubscribersPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN", "/admin/subscribers");
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [t, shell] = await Promise.all([getContent("admin.subscribers"), getContent("admin.shell")]);
  const n = async (w?: ReturnType<typeof and>) => (await db.select({ n: sql<number>`count(*)` }).from(S).where(w).get())?.n ?? 0;
  const q = one("q").toLowerCase().replace(/[%_]/g, "").slice(0, 80);
  const where = q ? like(S.email, `%${q}%`) : undefined;
  const total = await n(where);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(Math.max(1, Number(one("page")) || 1), pages);
  const rows = (await db.select().from(S).where(where).orderBy(desc(S.createdAt)).limit(PER_PAGE).offset((page - 1) * PER_PAGE).all());
  const active = await n(eq(S.status, "SUBSCRIBED"));
  const lastSend = (await readActivity(eq(schema.auditLog.action, "subscriber.send"), 1))[0];
  const chart = await weeklyCounts("subscribers");
  const activity = await recentActivity(["Subscribers"], 4);
  const mailOn = mailEnabled();
  const okText = one("ok") === "sent" ? fill(t.sent, { n: one("n") }) : one("ok") ? shell.saved : "";

  return (
    <>
      <PageHead icon="star" title={t.title} subtitle={t.subtitle} />
      <Flash text={okText} />
      <Flash text={one("err")} kind="error" />

      <div className="st-cards">
        <StatCard tone="blue" icon="mail" value={active} label={t.cards.total} href="/admin/subscribers" link={shell.viewDetails} />
        <StatCard tone="green" icon="userPlus" value={await n(and(gte(S.createdAt, startOfMonth())))} label={t.cards.new} href="/admin/subscribers" link={shell.viewDetails} />
        <StatCard tone="amber" icon="userMinus" value={await n(and(eq(S.status, "UNSUBSCRIBED"), gte(S.unsubscribedAt, startOfMonth())))} label={t.cards.unsub} href="/admin/subscribers" link={shell.viewDetails} />
        <StatCard tone="lavender" icon="send" value={lastSend ? dayShort(lastSend.createdAt) : t.cards.never} label={t.cards.last} href="/admin/activity?area=Subscribers" link={shell.viewDetails} />
      </div>

      <div className="st-grid st-grid-main">
        <Panel icon="list" title={t.listTitle} action={
          <span className="st-actions">
            <form action="/admin/subscribers" className="st-mini-search" role="search"><Icon name="search" /><input name="q" defaultValue={one("q")} placeholder={t.search} aria-label={t.search} maxLength={80} /></form>
            <a href="/admin/subscribers/export" download className="st-btn st-btn-sm"><Icon name="download" />{t.export}</a>
          </span>
        }>
          <div className="st-table-wrap">
            <table className="st-table st-stack">
              <thead><tr><th>#</th><th>{t.columns.email}</th><th>{t.columns.joined}</th><th>{t.columns.source}</th><th>{t.columns.status}</th><th>{t.columns.actions}</th></tr></thead>
              <tbody>
                {rows.length === 0 && <tr className="st-empty-row"><td colSpan={6}>{shell.none}</td></tr>}
                {rows.map((r, i) => (
                  <tr key={r.email}>
                    <td data-label="#">{(page - 1) * PER_PAGE + i + 1}</td>
                    <td data-label={t.columns.email}>{r.email}</td>
                    <td data-label={t.columns.joined} className="nw">{day(r.createdAt)}</td>
                    <td data-label={t.columns.source}>{r.source}</td>
                    <td data-label={t.columns.status}><Pill kind={r.status}>{t.statuses[r.status]}</Pill></td>
                    <td data-label={t.columns.actions}>
                      <form action={removeSubscriber}><input type="hidden" name="email" value={r.email} />
                        <ConfirmButton className="st-btn st-btn-sm st-btn-danger" message={fill(t.removeConfirm, { email: r.email })}><Icon name="trash" />{t.remove}</ConfirmButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} pages={pages} href={(p) => `/admin/subscribers?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            showing={fill(shell.showing, { from: rows.length ? (page - 1) * PER_PAGE + 1 : 0, to: (page - 1) * PER_PAGE + rows.length, total })} />
        </Panel>

        <div className="st-col">
          <Panel icon="chart" title={t.chartTitle}><BarChart labels={chart.labels} series={[{ name: t.cards.new, values: chart.values }]} height={150} /></Panel>
          <Panel icon="send" title={t.sendTitle}>
            <form action={sendSubscriberUpdate} className="st-form">
              <label className="st-field stack">{t.subject}<input name="subject" required maxLength={120} placeholder={t.subjectPlaceholder} disabled={!mailOn} /></label>
              <label className="st-field stack">{t.message}<textarea name="message" required rows={4} maxLength={5000} placeholder={t.messagePlaceholder} disabled={!mailOn} /></label>
              {mailOn ? (
                <ConfirmButton className="st-btn" message={fill(t.send, { n: active })}><Icon name="send" />{fill(t.send, { n: active })}</ConfirmButton>
              ) : <p className="st-flash st-flash-error">{t.mailOff}</p>}
              <p className="st-muted">{t.sendNote}</p>
            </form>
          </Panel>
        </div>
      </div>

      <Panel icon="pulse" title={t.activityTitle} action={<Link href="/admin/activity?area=Subscribers" className="st-link">{shell.viewAll} <Icon name="arrow" /></Link>}>
        <ActivityList rows={activity} empty={shell.none} strip />
      </Panel>
    </>
  );
}
