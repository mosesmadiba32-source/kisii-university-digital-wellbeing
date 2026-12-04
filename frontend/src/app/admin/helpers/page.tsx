// /admin/helpers — helpers list, invites, response times, change role, remove.
/* eslint-disable @next/next/no-img-element -- small uploaded photos served by /media; next/image adds nothing here */
import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { openCountsByHelper } from "@/lib/server/requests";
import { recentActivity } from "@/lib/server/activity";
import { startOfMonth } from "@/lib/server/stats";
import { ago, day, fill, nowMs } from "@/lib/format";
import Icon from "@/components/staff/Icon";
import ConfirmButton from "@/components/ui/ConfirmButton";
import { ActivityList, Flash, Pager, Panel, PageHead, Pill, StatCard } from "@/components/staff/ui";
import { Donut } from "@/components/staff/charts";
import { cancelInvite, changeStaffRole, inviteStaff, removeStaff } from "../actions";

export const instant = false;
export const metadata: Metadata = { title: "Helpers | Admin | Kisii University Digital Wellbeing" };

const PER_PAGE = 8;
type SP = Record<string, string | string[] | undefined>;

export default async function HelpersPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN", "/admin/helpers");
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [t, shell] = await Promise.all([getContent("admin.helpers"), getContent("admin.shell")]);
  const helpers = (await db.select().from(schema.users).where(eq(schema.users.role, "HELPER")).orderBy(schema.users.displayName).all());
  const openBy = await openCountsByHelper();
  const onDuty = helpers.filter((h) => h.availability === "ON_DUTY").length;
  const onBreak = helpers.filter((h) => h.availability === "ON_BREAK").length;
  const R = schema.supportRequests;
  const closedMonth = (await db.select({ n: sql<number>`count(*)` }).from(R).where(and(eq(R.status, "CLOSED"), isNotNull(R.helperId), gte(R.closedAt, startOfMonth()))).get())?.n ?? 0;

  // Response time: from assignment to the helper's first reply, last 90 days.
  const replied = (await db.select({ a: R.assignedAt, f: R.firstReplyAt }).from(R)
    .where(and(isNotNull(R.firstReplyAt), isNotNull(R.assignedAt), gte(R.assignedAt, new Date(nowMs() - 90 * 864e5)))).all());
  const hours = replied.map((r) => (r.f!.getTime() - r.a!.getTime()) / 3600e3);
  const fast = hours.filter((h) => h <= 1).length, medium = hours.filter((h) => h > 1 && h <= 6).length, slow = hours.filter((h) => h > 6).length;
  const rate = hours.length ? Math.round(((fast + medium) / hours.length) * 100) : 0;

  const page = Math.max(1, Number(one("page")) || 1);
  const pages = Math.max(1, Math.ceil(helpers.length / PER_PAGE));
  const shown = helpers.slice((Math.min(page, pages) - 1) * PER_PAGE, Math.min(page, pages) * PER_PAGE);
  const viewing = helpers.find((h) => h.id === one("view"));
  const invites = (await db.select().from(schema.staffInvites).where(and(isNull(schema.staffInvites.acceptedAt), gte(schema.staffInvites.expiresAt, new Date()))).all());
  const activity = await recentActivity(["Helpers"], 4);
  const ok = one("ok");

  return (
    <>
      <PageHead icon="users" title={t.title} subtitle={t.subtitle} />
      <Flash text={ok ? shell.saved : ""} />
      <Flash text={one("err")} kind="error" />

      <div className="st-cards">
        <StatCard tone="blue" icon="users" value={helpers.length} label={t.cards.total} href="/admin/helpers" link={shell.viewAll} />
        <StatCard tone="green" icon="check" value={onDuty} label={t.cards.active} href="/admin/requests" link={shell.viewDetails} />
        <StatCard tone="amber" icon="clock" value={onBreak} label={t.cards.break} href="/admin/helpers" link={shell.viewDetails} />
        <StatCard tone="lavender" icon="checkCircle" value={closedMonth} label={t.cards.handled} href="/admin/requests?status=CLOSED&range=30" link={shell.viewDetails} />
      </div>

      <div className="st-grid st-grid-main">
        <div className="st-col">
          <Panel icon="users" title={t.listTitle} action={<Link href="/admin/helpers?invite=1" className="st-btn"><Icon name="plus" />{t.invite}</Link>}>
            <div className="st-table-wrap">
              <table className="st-table st-stack">
                <thead><tr><th>{t.columns.photo}</th><th>{t.columns.name}</th><th>{t.columns.role}</th><th>{t.columns.status}</th><th className="num">{t.columns.open}</th><th>{t.columns.actions}</th></tr></thead>
                <tbody>
                  {shown.length === 0 && <tr className="st-empty-row"><td colSpan={6}>{shell.none}</td></tr>}
                  {shown.map((h) => (
                    <tr key={h.id} className={h.id === viewing?.id ? "is-selected" : undefined}>
                      <td data-label={t.columns.photo}>{h.photoUrl ? <img src={h.photoUrl} alt="" className="st-face" /> : <span className="st-face-empty">{(h.displayName ?? "?").charAt(0)}</span>}</td>
                      <td data-label={t.columns.name}><strong>{h.displayName}</strong></td>
                      <td data-label={t.columns.role}>{h.helperType ? shell.helperTypes[h.helperType] : ""}</td>
                      <td data-label={t.columns.status}><Pill kind={h.availability}>{shell.availability[h.availability]}</Pill></td>
                      <td data-label={t.columns.open} className="num">{openBy.get(h.id) ?? 0}</td>
                      <td data-label={t.columns.actions}>
                        <span className="st-actions">
                          <Link href={`/admin/helpers?view=${h.id}`} className="st-btn st-btn-sm st-btn-blue">{t.view}</Link>
                          {h.staffEmail && <a href={`mailto:${h.staffEmail}`} className="st-btn st-btn-sm">{t.email}</a>}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={Math.min(page, pages)} pages={pages} href={(p) => `/admin/helpers?page=${p}`}
              showing={fill(shell.showing, { from: shown.length ? (Math.min(page, pages) - 1) * PER_PAGE + 1 : 0, to: (Math.min(page, pages) - 1) * PER_PAGE + shown.length, total: helpers.length })} />
          </Panel>

          <Panel icon="clock" title={t.activityTitle} action={<Link href="/admin/activity?area=Helpers" className="st-link">{shell.viewAll} <Icon name="arrow" /></Link>}>
            <ActivityList rows={activity} empty={shell.none} />
          </Panel>
        </div>

        <div className="st-col">
          {one("invite") === "1" && (
            <Panel icon="userPlus" title={t.inviteTitle}>
              <form action={inviteStaff} className="st-form">
                <label className="st-field stack">{t.inviteName}<input name="name" required minLength={2} maxLength={60} autoComplete="off" /></label>
                <label className="st-field stack">{t.inviteEmail}<input name="email" type="email" required maxLength={200} autoComplete="off" /></label>
                <label className="st-field stack">{t.inviteType}
                  <select name="kind" defaultValue="COUNSELLOR">
                    <option value="COUNSELLOR">{shell.helperTypes.COUNSELLOR}</option>
                    <option value="PEER">{shell.helperTypes.PEER}</option>
                  </select>
                </label>
                <p className="st-muted">{t.inviteHint}</p>
                <div className="st-form-actions">
                  <button type="submit" className="st-btn"><Icon name="send" />{t.inviteSend}</button>
                  <Link href="/admin/helpers" className="st-btn st-btn-outline">{shell.cancel}</Link>
                </div>
              </form>
            </Panel>
          )}

          {viewing && (
            <Panel icon="idcard" title={t.detailsTitle}>
              <ul className="st-people"><li>
                {viewing.photoUrl ? <img src={viewing.photoUrl} alt="" /> : <span className="st-face-empty">{(viewing.displayName ?? "?").charAt(0)}</span>}
                <div><strong>{viewing.displayName}</strong><span>{viewing.staffEmail}</span></div>
              </li></ul>
              <dl className="st-dl">
                <dt>{t.columns.role}</dt><dd>{viewing.helperType ? shell.helperTypes[viewing.helperType] : ""}</dd>
                <dt>{t.columns.status}</dt><dd><Pill kind={viewing.availability}>{shell.availability[viewing.availability]}</Pill></dd>
                <dt>{t.columns.open}</dt><dd>{openBy.get(viewing.id) ?? 0}</dd>
                <dt>{t.lastActive}</dt><dd>{ago(viewing.lastSeenAt)}</dd>
                <dt>{t.joined}</dt><dd>{day(viewing.createdAt)}</dd>
              </dl>
              <form action={changeStaffRole} className="st-form-actions">
                <input type="hidden" name="userId" value={viewing.id} />
                <select name="kind" defaultValue={viewing.helperType ?? "COUNSELLOR"} className="st-input" style={{ maxWidth: 200 }} aria-label={t.changeRole}>
                  <option value="COUNSELLOR">{shell.helperTypes.COUNSELLOR}</option>
                  <option value="PEER">{shell.helperTypes.PEER}</option>
                  <option value="ADMIN">{shell.roles.ADMIN}</option>
                </select>
                <button type="submit" className="st-btn st-btn-sm st-btn-outline">{t.changeRole}</button>
              </form>
              <form action={removeStaff}>
                <input type="hidden" name="userId" value={viewing.id} />
                <ConfirmButton className="st-btn st-btn-sm st-btn-danger" message={fill(t.removeConfirm, { name: viewing.displayName ?? "" })}><Icon name="userMinus" />{t.remove}</ConfirmButton>
              </form>
            </Panel>
          )}

          <Panel icon="chart" title={t.performanceTitle}>
            {hours.length === 0 ? <p className="st-muted">{t.noData}</p> : (
              <Donut center={`${rate}%`} sub={t.responseRate} parts={[
                { label: t.buckets.fast, value: fast, color: "#41DC8C" },
                { label: t.buckets.medium, value: medium, color: "#3477FD" },
                { label: t.buckets.slow, value: slow, color: "#A747FC" },
              ]} />
            )}
          </Panel>

          {invites.length > 0 && (
            <Panel icon="send" title={t.invitesTitle}>
              <ul className="st-people">
                {invites.map((i) => (
                  <li key={i.email}>
                    <span className="st-face-empty">{i.displayName.charAt(0)}</span>
                    <div><strong>{i.displayName}</strong><span>{i.email} · {t.expires} {day(i.expiresAt)}</span></div>
                    <form action={cancelInvite}><input type="hidden" name="email" value={i.email} /><button type="submit" className="st-btn st-btn-sm st-btn-danger">{t.cancelInvite}</button></form>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel icon="shieldCheck" title={t.guidelinesTitle} tone="lavender">
            <p>{t.guidelinesText}</p>
            <Link href="/admin/guidelines" className="st-link">{t.guidelinesLink} <Icon name="arrow" /></Link>
          </Panel>
        </div>
      </div>
    </>
  );
}
