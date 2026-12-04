// /admin — Admin dashboard: what needs attention, numbers, latest requests, helpers on duty, shortcuts, recent activity.
/* eslint-disable @next/next/no-img-element -- small uploaded photos served by /media; next/image adds nothing here */
import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { getSettings } from "@/lib/server/settings";
import { openCountsByHelper } from "@/lib/server/requests";
import { recentActivity } from "@/lib/server/activity";
import { ACTIVE, MOOD_COLORS, count, moodWeek, waitingWhere, weeklyRequests } from "@/lib/server/stats";
import { staffNames } from "@/lib/server/staff";
import { contactsNeedingCheck } from "@/lib/server/urgent-admin";
import { dayTime, fill, greetingKey, longDay, refCode } from "@/lib/format";
import Icon from "@/components/staff/Icon";
import { ActivityList, Panel, Pill, StatCard } from "@/components/staff/ui";
import { BarChart, Donut } from "@/components/staff/charts";

export const instant = false;
export const metadata: Metadata = { title: "Admin Dashboard | Kisii University Digital Wellbeing" };

const R = schema.supportRequests;

export default async function AdminDashboard() {
  const user = await requireRole("ADMIN", "/admin");
  const [t, shell, home, book, settings] = await Promise.all([
    getContent("admin.dashboard"), getContent("admin.shell"), getContent("seeker.home"), getContent("seeker.book"), getSettings(),
  ]);
  const now = new Date();
  const open = await count(ACTIVE);
  const waiting = await count(waitingWhere());
  const unassigned = await count(and(eq(R.status, "OPEN"), isNull(R.helperId)));
  const urgent = await count(and(eq(R.status, "OPEN"), eq(R.kind, "URGENT_CALLBACK")));
  const helpersOnDuty = (await db.select({ n: sql<number>`count(*)` }).from(schema.users).where(and(eq(schema.users.role, "HELPER"), eq(schema.users.availability, "ON_DUTY"))).get())?.n ?? 0;
  const helpersTotal = (await db.select({ n: sql<number>`count(*)` }).from(schema.users).where(eq(schema.users.role, "HELPER")).get())?.n ?? 0;
  const mood = await moodWeek();
  const weekly = await weeklyRequests();
  const needsCheck = await contactsNeedingCheck(settings.contactCheckDays);
  const names = await staffNames();
  const openBy = await openCountsByHelper();
  const latest = (await db.select().from(R).orderBy(desc(R.createdAt)).limit(5).all());
  const onDuty = (await db.select().from(schema.users).where(and(eq(schema.users.role, "HELPER"), inArray(schema.users.availability, ["ON_DUTY"]))).all())
    .sort((a, b) => (openBy.get(b.id) ?? 0) - (openBy.get(a.id) ?? 0)).slice(0, 3);
  const activity = await recentActivity(null, 4);
  const me = names.get(user.id)?.name ?? "";

  const attention: string[] = [];
  if (urgent > 0) attention.push(urgent === 1 ? t.attention.urgentOne : fill(t.attention.urgent, { n: urgent }));
  if (unassigned > 0) attention.push(unassigned === 1 ? t.attention.unassignedOne : fill(t.attention.unassigned, { n: unassigned }));
  if (helpersOnDuty === 0) attention.push(t.attention.noHelper);
  if (needsCheck > 0) attention.push(fill(t.attention.contacts, { n: needsCheck }));

  return (
    <>
      <div className="st-head">
        <h1 style={{ flexWrap: "wrap" }}>
          {t.greeting[greetingKey(now) as keyof typeof t.greeting]}, {me}
          <span className="st-head-date"><Icon name="calendar" />{longDay(now)}</span>
        </h1>
      </div>

      <div className="st-cards">
        <StatCard tone="blue" icon="file" value={open} label={t.cards.open} href="/admin/requests?status=active" link={shell.viewDetails} />
        <StatCard tone={waiting > 0 ? "amber" : "green"} icon="clock" value={waiting} label={waiting > 0 ? t.cards.waiting : t.cards.nothingWaiting} href="/admin/requests?status=waiting" link={shell.viewDetails} />
        <StatCard tone="lavender" icon="users" value={helpersOnDuty} label={t.cards.helpers} href="/admin/helpers" link={shell.viewDetails} />
        <StatCard tone="lavender" icon="smile" value={mood.total} label={t.cards.checkins} href="/admin/students" link={shell.viewDetails}
          extra={mood.change !== null ? <span className={mood.change >= 0 ? "st-up" : "st-down"}>{mood.change >= 0 ? "↑" : "↓"} {Math.abs(mood.change)}%</span> : null} />
      </div>

      <div className={attention.length ? "st-attn" : "st-attn st-attn-ok"} role={attention.length ? "alert" : "status"}>
        <span className="st-attn-icon"><Icon name={attention.length ? "alert" : "check"} /></span>
        <div>
          <h2>{attention.length ? t.attentionTitle : t.attention.allClear}</h2>
          {attention.length > 0 && <ul>{attention.map((a) => <li key={a}>{a}</li>)}</ul>}
        </div>
        {unassigned > 0 && <Link href="/admin/requests?status=OPEN" className="st-btn st-btn-red"><Icon name="userPlus" />{t.assign}</Link>}
      </div>

      <div className="st-grid st-grid-2" style={{ gridTemplateColumns: "minmax(0, 1.45fr) minmax(0, 1fr)" }}>
        <Panel icon="chart" title={t.chartTitle}>
          <BarChart labels={weekly.labels} series={Object.entries(weekly.series).map(([k, v]) => ({ name: book.kinds[k as keyof typeof book.kinds], values: v }))} />
        </Panel>
        <Panel icon="smile" title={t.moodTitle}>
          <Donut center={String(mood.total)} sub={t.moodTotal} parts={home.checkIn.moods.map((m) => ({ label: m.label, value: mood.by[m.key as keyof typeof mood.by] ?? 0, color: MOOD_COLORS[m.key as keyof typeof MOOD_COLORS] }))} />
        </Panel>
      </div>

      <div className="st-grid" style={{ gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 0.95fr) minmax(0, 0.85fr)" }}>
        <Panel icon="list" title={t.latestTitle} action={<Link href="/admin/requests" className="st-link">{shell.viewAll} <Icon name="arrow" /></Link>}>
          <div className="st-table-wrap">
            <table className="st-table st-stack">
              <thead><tr><th>{t.columns.ref}</th><th>{t.columns.type}</th><th>{t.columns.date}</th><th>{t.columns.status}</th><th>{t.columns.helper}</th><th>{t.columns.action}</th></tr></thead>
              <tbody>
                {latest.length === 0 && <tr className="st-empty-row"><td colSpan={6}>{shell.none}</td></tr>}
                {latest.map((r) => (
                  <tr key={r.id}>
                    <td data-label={t.columns.ref} className="nw">{refCode(shell.refPrefix, r.refNo, r.createdAt)}</td>
                    <td data-label={t.columns.type}>{r.kind === "URGENT_CALLBACK" ? <Pill kind="urgent">{book.kinds[r.kind]}</Pill> : book.kinds[r.kind]}</td>
                    <td data-label={t.columns.date} className="nw">{dayTime(r.createdAt)}</td>
                    <td data-label={t.columns.status}><Pill kind={r.status}>{shell.statuses[r.status]}</Pill></td>
                    <td data-label={t.columns.helper}>{r.helperId ? names.get(r.helperId)?.name ?? "—" : "—"}</td>
                    <td data-label={t.columns.action}>
                      {r.status === "CLOSED" || r.status === "CANCELLED" ? "—" : (
                        <Link href={`/admin/requests?assign=${r.id}`} className={`st-btn st-btn-sm ${r.helperId ? "st-btn-outline" : ""}`}>{r.helperId ? t.reassign : t.assign}</Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel icon="users" title={t.helpersTitle} action={<Link href="/admin/helpers" className="st-btn st-btn-sm">{fill(t.viewAllHelpers, { n: helpersTotal })} <Icon name="arrow" /></Link>}>
          {onDuty.length === 0 ? <p className="st-muted">{t.noHelpersOnDuty}</p> : (
            <ul className="st-people">
              {onDuty.map((h) => (
                <li key={h.id}>
                  {h.photoUrl ? <img src={h.photoUrl} alt="" /> : <span className="st-face-empty">{(h.displayName ?? "?").charAt(0)}</span>}
                  <div><strong>{h.displayName}</strong><span>{h.helperType ? shell.helperTypes[h.helperType] : ""}</span></div>
                  <Pill kind="count">{fill(t.openCount, { n: openBy.get(h.id) ?? 0 })}</Pill>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel icon="zap" title={t.shortcutsTitle}>
          <nav className="st-shortcuts">
            {t.shortcuts.map((s) => <Link key={s.label} href={s.href}><Icon name={s.icon} />{s.label}</Link>)}
          </nav>
        </Panel>
      </div>

      <Panel icon="pulse" title={t.activityTitle} action={<Link href="/admin/activity" className="st-link">{shell.viewAll} <Icon name="arrow" /></Link>} tone="navy" className="st-activity-strip">
        <ActivityList rows={activity} empty={shell.none} strip />
      </Panel>
    </>
  );
}
