// /admin/settings — general details, sign-in methods, admins & roles, privacy periods, security limits.
/* eslint-disable @next/next/no-img-element -- small uploaded photos served by /media; next/image adds nothing here */
import type { Metadata } from "next";
import Link from "next/link";
import { and, gte, inArray, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { getSettings } from "@/lib/server/settings";
import { googleEnabled } from "@/lib/server/google";
import { mainAdminEmails } from "@/lib/server/users";
import { recentActivity } from "@/lib/server/activity";
import { day, fill } from "@/lib/format";
import Icon from "@/components/staff/Icon";
import CrestField from "@/components/staff/CrestField";
import ConfirmButton from "@/components/ui/ConfirmButton";
import { ActivityList, Flash, Panel, PageHead, Pill } from "@/components/staff/ui";
import { cancelInvite, changeStaffRole, inviteStaff, removeStaff, saveSettings, uploadImage } from "../actions";

export const instant = false;
export const metadata: Metadata = { title: "Settings | Admin | Kisii University Digital Wellbeing" };

type SP = Record<string, string | string[] | undefined>;
const TABS = ["general", "signin", "roles", "privacy", "security"] as const;

export default async function SettingsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await requireRole("ADMIN", "/admin/settings");
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [t, shell, s, helpersT] = await Promise.all([getContent("admin.settings"), getContent("admin.shell"), getSettings(), getContent("admin.helpers")]);
  const tab = (TABS as readonly string[]).includes(one("tab")) ? one("tab") : "general";
  const staff = (await db.select().from(schema.users).where(inArray(schema.users.role, ["ADMIN", "HELPER"])).orderBy(schema.users.role, schema.users.displayName).all());
  const invites = (await db.select().from(schema.staffInvites).where(and(isNull(schema.staffInvites.acceptedAt), gte(schema.staffInvites.expiresAt, new Date()))).all());
  const mains = mainAdminEmails();
  const activity = await recentActivity(["Settings"], 4);
  const kindOf = (u: (typeof staff)[number]) => (u.role === "ADMIN" ? "ADMIN" : u.helperType ?? "COUNSELLOR");
  const months = (k: string, opts: number[], v: number) => (
    <select name={k} defaultValue={v}>{opts.map((o) => <option key={o} value={o}>{fill(t.months, { n: o })}</option>)}</select>
  );
  const pick = (k: string, opts: number[], v: number, word: string) => (
    <select name={k} defaultValue={v}>{opts.map((o) => <option key={o} value={o}>{fill(word, { n: o })}</option>)}</select>
  );
  const devOn = process.env.DEV_LOGIN === "true";

  return (
    <>
      <PageHead icon="settings" title={t.title} subtitle={t.subtitle} />
      <nav className="st-tabs">
        {TABS.map((k) => <Link key={k} href={`/admin/settings?tab=${k}`} className={k === tab ? "is-active" : undefined}>{t.tabs[k]}</Link>)}
      </nav>
      <Flash text={one("ok") ? shell.saved : ""} />
      <Flash text={one("err")} kind="error" />

      <div className="st-grid" style={{ gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 1fr)" }}>
        <div className="st-col">
          <Panel icon="settings" title={t.generalTitle}>
            <form action={saveSettings} className="st-form">
              <input type="hidden" name="tab" value="general" />
              <label className="st-field">{t.fields.platformName}<input name="platformName" defaultValue={s.platformName} required maxLength={80} /></label>
              <label className="st-field">{t.fields.tagline}<input name="tagline" defaultValue={s.tagline} required maxLength={40} /></label>
              <div className="st-field">{t.fields.crest}<CrestField name="crest" initial={s.crest} label={t.replaceImage} hint={t.crestHint} upload={uploadImage} /></div>
              <label className="st-field">{t.fields.supportEmail}<input name="supportEmail" type="email" defaultValue={s.supportEmail} required maxLength={200} /></label>
              <div className="st-field">{t.fields.timeZone}<span>{s.timeZone}</span></div>
              <div className="st-form-actions"><button type="submit" className="st-btn"><Icon name="check" />{shell.save}</button></div>
            </form>
          </Panel>

          <Panel icon="users" title={t.rolesTitle} action={<Link href="/admin/settings?tab=roles&invite=1" className="st-btn"><Icon name="plus" />{t.inviteAdmin}</Link>}>
            {(tab === "roles" && one("invite") === "1") && (
              <form action={inviteStaff} className="st-form" style={{ marginBottom: 8 }}>
                <input type="hidden" name="back" value="settings" />
                <label className="st-field">{helpersT.inviteName}<input name="name" required minLength={2} maxLength={60} /></label>
                <label className="st-field">{helpersT.inviteEmail}<input name="email" type="email" required maxLength={200} /></label>
                <label className="st-field">{helpersT.inviteType}
                  <select name="kind" defaultValue="ADMIN">{Object.entries(t.inviteRoles).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                </label>
                <div className="st-form-actions"><button type="submit" className="st-btn"><Icon name="send" />{helpersT.inviteSend}</button><Link href="/admin/settings?tab=roles" className="st-btn st-btn-outline">{shell.cancel}</Link></div>
              </form>
            )}
            <div className="st-table-wrap">
              <table className="st-table st-stack">
                <thead><tr><th>{t.roleColumns.name}</th><th>{t.roleColumns.email}</th><th>{t.roleColumns.role}</th><th>{t.roleColumns.added}</th><th>{t.roleColumns.actions}</th></tr></thead>
                <tbody>
                  {staff.map((u) => {
                    const main = !!u.staffEmail && mains.includes(u.staffEmail);
                    const kind = kindOf(u);
                    return (
                      <tr key={u.id}>
                        <td data-label={t.roleColumns.name}><strong>{u.displayName}</strong></td>
                        <td data-label={t.roleColumns.email}>{u.staffEmail}</td>
                        <td data-label={t.roleColumns.role}>{main ? <Pill kind="admin">{t.mainAdmin}</Pill> : <Pill kind={kind === "ADMIN" ? "admin" : kind === "PEER" ? "peer" : "counsellor"}>{t.inviteRoles[kind as keyof typeof t.inviteRoles]}</Pill>}</td>
                        <td data-label={t.roleColumns.added} className="nw">{day(u.createdAt)}</td>
                        <td data-label={t.roleColumns.actions}>
                          {main ? <span className="st-muted">{t.cannotRemove}</span> : (
                            <span className="st-actions">
                              <form action={changeStaffRole} className="st-actions">
                                <input type="hidden" name="userId" value={u.id} /><input type="hidden" name="back" value="settings" />
                                <select name="kind" defaultValue={kind} className="st-input" style={{ width: 150, minHeight: 30, padding: "2px 8px" }} aria-label={t.changeRole}>
                                  {Object.entries(t.inviteRoles).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                                </select>
                                <button type="submit" className="st-btn st-btn-sm st-btn-outline">{t.changeRole}</button>
                              </form>
                              {u.id !== me.id && (
                                <form action={removeStaff}><input type="hidden" name="userId" value={u.id} /><input type="hidden" name="back" value="settings" />
                                  <ConfirmButton className="st-btn st-btn-sm st-btn-danger" message={fill(helpersT.removeConfirm, { name: u.displayName ?? "" })}>{t.remove}</ConfirmButton>
                                </form>
                              )}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {invites.map((i) => (
                    <tr key={i.email}>
                      <td data-label={t.roleColumns.name}>{i.displayName}</td>
                      <td data-label={t.roleColumns.email}>{i.email}</td>
                      <td data-label={t.roleColumns.role}><Pill kind="needs">{helpersT.invitesTitle}</Pill></td>
                      <td data-label={t.roleColumns.added} className="nw">{helpersT.expires} {day(i.expiresAt)}</td>
                      <td data-label={t.roleColumns.actions}><form action={cancelInvite}><input type="hidden" name="email" value={i.email} /><input type="hidden" name="back" value="settings" /><button className="st-btn st-btn-sm st-btn-danger">{helpersT.cancelInvite}</button></form></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="st-muted">{t.inviteHint}</p>
          </Panel>
        </div>

        <div className="st-col">
          <Panel icon="key" title={t.signinTitle}>
            <ul className="st-people">
              <li><span className="st-face-empty">G</span><div><strong>{t.google}</strong><span>{googleEnabled() ? t.connected : t.notConnected}</span></div>
                <Pill kind={googleEnabled() ? "active" : "offline"}>{googleEnabled() ? t.connected : "Off"}</Pill></li>
              <li><img src={s.crest} alt="" style={{ objectFit: "contain" }} /><div><strong>{t.kisii}</strong><span>{t.waitingIt}</span></div><Pill kind="offline">Off</Pill></li>
            </ul>
            <p className="st-muted">{t.signinNote}</p>
          </Panel>

          <Panel icon="shield" title={t.privacyTitle}>
            <form action={saveSettings} className="st-form">
              <input type="hidden" name="tab" value="privacy" />
              <label className="st-field">{t.privacyFields.closedRequestsMonths}{months("closedRequestsMonths", [6, 12, 24, 36], s.retention.closedRequestsMonths)}</label>
              <label className="st-field">{t.privacyFields.auditMonths}{months("auditMonths", [6, 12, 24, 36], s.retention.auditMonths)}</label>
              <label className="st-field">{t.privacyFields.inactiveStudentMonths}{months("inactiveStudentMonths", [12, 24, 36, 48], s.retention.inactiveStudentMonths)}</label>
              <div className="st-field">{t.moodData}<strong>{t.totalsOnly}</strong></div>
              <div className="st-form-actions"><button type="submit" className="st-btn"><Icon name="check" />{shell.save}</button></div>
            </form>
          </Panel>

          <Panel icon="lock" title={t.securityTitle}>
            <form action={saveSettings} className="st-form">
              <input type="hidden" name="tab" value="security" />
              <label className="st-field">{t.securityFields.sessionDays}{pick("sessionDays", [1, 3, 7, 14], s.security.sessionDays, t.days)}</label>
              <label className="st-field">{t.securityFields.requestsPerHour}{pick("requestsPerHour", [3, 5, 10], s.security.requestsPerHour, t.perHour)}</label>
              <label className="st-field">{t.securityFields.messagesPerHour}{pick("messagesPerHour", [20, 30, 60], s.security.messagesPerHour, t.perHour)}</label>
              <label className="st-field">{t.checkDays}{pick("contactCheckDays", [14, 30, 60, 90], s.contactCheckDays, t.days)}</label>
              <div className="st-field">{t.encryption}<Pill kind="active">{t.encryptionOn}</Pill></div>
              <div className="st-field">{t.devLogin}<Pill kind={devOn ? "blocked" : "active"}>{devOn ? t.devOn : t.devOff}</Pill></div>
              <div className="st-form-actions"><button type="submit" className="st-btn"><Icon name="check" />{shell.save}</button></div>
            </form>
          </Panel>
        </div>
      </div>

      <Panel icon="clock" title={t.recentTitle}><ActivityList rows={activity} empty={shell.none} strip /></Panel>
    </>
  );
}
