// /admin/students — student accounts as private codes only; block/unblock; notice to all; mood totals.
import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, gte, isNotNull, like, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { recentActivity } from "@/lib/server/activity";
import { MOOD_COLORS, moodWeek, startOfMonth, weeklyCounts } from "@/lib/server/stats";
import { day, fill, studentCode, nowMs } from "@/lib/format";
import Icon from "@/components/staff/Icon";
import ConfirmButton from "@/components/ui/ConfirmButton";
import { ActivityList, Checklist, Flash, Pager, Panel, PageHead, Pill, StatCard } from "@/components/staff/ui";
import { Donut, LineChart } from "@/components/staff/charts";
import { blockStudent, sendNoticeToAll, unblockStudent } from "../actions";

export const instant = false;
export const metadata: Metadata = { title: "Students | Admin | Kisii University Digital Wellbeing" };

const PER_PAGE = 8;
const U = schema.users;
type SP = Record<string, string | string[] | undefined>;

export default async function StudentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN", "/admin/students");
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [t, shell, home] = await Promise.all([getContent("admin.students"), getContent("admin.shell"), getContent("seeker.home")]);
  const seekers = eq(U.role, "SEEKER");
  const n = async (w: ReturnType<typeof and>) => (await db.select({ n: sql<number>`count(*)` }).from(U).where(w).get())?.n ?? 0;
  const week = new Date(nowMs() - 7 * 864e5);

  // Search by code: "STU-7F3A9C" or "7f3a9c" matches the start of the one-way code.
  const q = one("q").replace(/^stu-/i, "").replace(/[^0-9a-f]/gi, "").toLowerCase().slice(0, 12);
  const where = q ? and(seekers, like(U.subjectHash, `${q}%`)) : seekers;
  const total = await n(where);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = Math.min(Math.max(1, Number(one("page")) || 1), pages);
  const reqCount = sql<number>`(select count(*) from support_requests r where r.user_id = "users"."id")`;
  const rows = (await db.select({ id: U.id, hash: U.subjectHash, provider: U.provider, createdAt: U.createdAt, lastSeenAt: U.lastSeenAt, blockedAt: U.blockedAt, blockedReason: U.blockedReason, requests: reqCount })
    .from(U).where(where).orderBy(desc(U.lastSeenAt)).limit(PER_PAGE).offset((page - 1) * PER_PAGE).all());

  const code = one("code").toUpperCase();
  const selected = code ? (await db.select({ id: U.id, hash: U.subjectHash, createdAt: U.createdAt, lastSeenAt: U.lastSeenAt, blockedAt: U.blockedAt, blockedReason: U.blockedReason, requests: reqCount })
    .from(U).where(and(seekers, like(U.subjectHash, `${code.replace(/^STU-/, "").toLowerCase()}%`))).get()) : undefined;

  const mood = await moodWeek();
  const signups = await weeklyCounts("users");
  const activity = await recentActivity(["Students"], 4);
  const lastActive = (d: Date) => {
    const days = Math.floor((nowMs() - d.getTime()) / 864e5);
    return days === 0 ? t.today : days === 1 ? t.yesterday : day(d);
  };
  const okText = one("ok") === "notice" ? fill(t.noticeSent, { n: one("n") }) : one("ok") ? shell.saved : "";
  const qs = (extra: Record<string, string>) => `/admin/students?${new URLSearchParams({ ...(one("q") && { q: one("q") }), page: String(page), ...extra })}`;

  return (
    <>
      <PageHead icon="users" title={t.title} subtitle={t.subtitle} />
      <Flash text={okText} />
      <Flash text={one("err")} kind="error" />

      <div className="st-cards">
        <StatCard tone="blue" icon="cap" value={(await n(seekers)).toLocaleString("en")} label={t.cards.total} href="/admin/students" link={shell.viewDetails} />
        <StatCard tone="green" icon="pulse" value={(await n(and(seekers, gte(U.lastSeenAt, week)))).toLocaleString("en")} label={t.cards.active} href="/admin/students" link={shell.viewDetails} />
        <StatCard tone="amber" icon="userPlus" value={(await n(and(seekers, gte(U.createdAt, startOfMonth())))).toLocaleString("en")} label={t.cards.new} href="/admin/students" link={shell.viewDetails} />
        <StatCard tone="lavender" icon="lock" value={await n(and(seekers, isNotNull(U.blockedAt)))} label={t.cards.blocked} href="/admin/activity?area=Students" link={shell.viewDetails} />
      </div>

      <div className="st-grid st-grid-main">
        <Panel icon="users" title={t.listTitle} action={
          <form action="/admin/students" className="st-mini-search" role="search"><Icon name="search" /><input name="q" defaultValue={one("q")} placeholder={t.search} aria-label={t.search} maxLength={14} /></form>
        }>
          <div className="st-table-wrap">
            <table className="st-table st-stack">
              <thead><tr><th>{t.columns.code}</th><th>{t.columns.first}</th><th>{t.columns.last}</th><th>{t.columns.method}</th><th className="num">{t.columns.requests}</th><th>{t.columns.status}</th><th>{t.columns.actions}</th></tr></thead>
              <tbody>
                {rows.length === 0 && <tr className="st-empty-row"><td colSpan={7}>{shell.none}</td></tr>}
                {rows.map((r) => {
                  const c = studentCode(r.hash);
                  return (
                    <tr key={r.id} className={selected?.id === r.id ? "is-selected" : undefined}>
                      <td data-label={t.columns.code} className="nw"><strong>{c}</strong></td>
                      <td data-label={t.columns.first} className="nw">{day(r.createdAt)}</td>
                      <td data-label={t.columns.last} className="nw">{lastActive(r.lastSeenAt)}</td>
                      <td data-label={t.columns.method}>{t.methods[r.provider as keyof typeof t.methods] ?? r.provider}</td>
                      <td data-label={t.columns.requests} className="num">{r.requests}</td>
                      <td data-label={t.columns.status}>{r.blockedAt ? <Pill kind="blocked">{t.blocked}</Pill> : <Pill kind="active">{t.active}</Pill>}</td>
                      <td data-label={t.columns.actions}>
                        <span className="st-actions">
                          <Link href={qs({ code: c })} className="st-btn st-btn-sm st-btn-blue"><Icon name="eye" />{t.view}</Link>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pager page={page} pages={pages} href={(p) => qs({ page: String(p) })}
            showing={fill(shell.showing, { from: rows.length ? (page - 1) * PER_PAGE + 1 : 0, to: (page - 1) * PER_PAGE + rows.length, total: total.toLocaleString("en") })} />
        </Panel>

        <div className="st-col">
          <Panel icon="chart" title={t.quickTitle}>
            <nav className="st-shortcuts">
              <Link href="/admin/students?notice=1"><Icon name="megaphone" />{t.notice}</Link>
              <a href="/admin/students/export" download><Icon name="download" />{t.export}</a>
            </nav>
            {one("notice") === "1" && (
              <form action={sendNoticeToAll} className="st-form">
                <label className="st-field stack">{t.noticeTitle}<input name="title" required maxLength={80} /></label>
                <label className="st-field stack">{t.noticeBody}<textarea name="body" required rows={3} maxLength={500} /></label>
                <div className="st-form-actions">
                  <ConfirmButton className="st-btn" message={t.noticeSend}><Icon name="send" />{t.noticeSend}</ConfirmButton>
                  <Link href="/admin/students" className="st-btn st-btn-outline">{shell.cancel}</Link>
                </div>
              </form>
            )}
          </Panel>
          <Panel icon="shield" title={t.privacyTitle} tone="lavender"><Checklist items={t.privacy} /></Panel>
          <Panel icon="pulse" title={`${t.cards.new} (W1–W8)`}><LineChart labels={signups.labels} values={signups.values} /></Panel>
        </div>
      </div>

      <div className="st-grid st-grid-3">
        <Panel icon="idcard" title={t.detailsTitle}>
          {!selected ? <p className="st-muted">{t.pickOne}</p> : (
            <>
              <dl className="st-dl">
                <dt>{t.details.code}</dt><dd><strong>{studentCode(selected.hash)}</strong></dd>
                <dt>{t.details.first}</dt><dd>{day(selected.createdAt)}</dd>
                <dt>{t.details.last}</dt><dd>{lastActive(selected.lastSeenAt)}</dd>
                <dt>{t.details.requests}</dt><dd>{selected.requests}</dd>
                <dt>{t.details.status}</dt><dd>{selected.blockedAt ? <Pill kind="blocked">{t.blocked}</Pill> : <Pill kind="active">{t.active}</Pill>}</dd>
                {selected.blockedReason && <><dt>{t.details.reason}</dt><dd>{selected.blockedReason}</dd></>}
              </dl>
              {selected.blockedAt ? (
                <form action={unblockStudent} className="st-form">
                  <input type="hidden" name="userId" value={selected.id} /><input type="hidden" name="code" value={studentCode(selected.hash)} />
                  <button type="submit" className="st-btn"><Icon name="unlock" />{t.unblockButton}</button>
                </form>
              ) : (
                <form action={blockStudent} className="st-form">
                  <input type="hidden" name="userId" value={selected.id} /><input type="hidden" name="code" value={studentCode(selected.hash)} />
                  <label className="st-field stack">{t.blockReason}<input name="reason" required minLength={3} maxLength={120} /></label>
                  <p className="st-muted">{t.blockHint}</p>
                  <ConfirmButton className="st-btn st-btn-red" message={`${t.blockButton}: ${studentCode(selected.hash)}?`}><Icon name="lock" />{t.blockButton}</ConfirmButton>
                </form>
              )}
            </>
          )}
        </Panel>
        <Panel icon="clock" title={t.activityTitle}><ActivityList rows={activity} empty={shell.none} /></Panel>
        <Panel icon="smile" title={t.moodTitle}>
          <Donut center={String(mood.total)} sub="Total" parts={home.checkIn.moods.map((m) => ({ label: m.label, value: mood.by[m.key as keyof typeof mood.by] ?? 0, color: MOOD_COLORS[m.key as keyof typeof MOOD_COLORS] }))} />
          <p className="st-muted" style={{ textAlign: "center" }}>{t.moodNote}</p>
        </Panel>
      </div>
    </>
  );
}
