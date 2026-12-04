// /admin/urgent-help — the "Need help now" panel: contacts (add, edit, check, show/hide, order, delete) and panel text.
import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/server/session";
import { getContent, SEED } from "@/lib/server/content";
import { getSettings } from "@/lib/server/settings";
import { recentActivity } from "@/lib/server/activity";
import { moodWeek } from "@/lib/server/stats";
import { needsCheck, readUrgentForAdmin } from "@/lib/server/urgent-admin";
import { day, dayShort, fill } from "@/lib/format";
import { hiddenReason, ICON_KEYS, ICON_STYLES } from "@/lib/urgent-support";
import { ICONS, STYLES } from "@/components/urgent/icons";
import Icon from "@/components/staff/Icon";
import ConfirmButton from "@/components/ui/ConfirmButton";
import ContentEditor from "@/components/staff/ContentEditor";
import { ActivityList, Checklist, Flash, Panel, PageHead, Pill, StatCard } from "@/components/staff/ui";
import { deleteContact, markContactChecked, moveContact, saveContact, saveUrgentPanelText, toggleContact, uploadImage } from "../actions";

export const instant = false;
export const metadata: Metadata = { title: "Urgent help | Admin | Kisii University Digital Wellbeing" };

type SP = Record<string, string | string[] | undefined>;

export default async function UrgentHelpPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN", "/admin/urgent-help");
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [t, shell, content, settings] = await Promise.all([getContent("admin.urgent"), getContent("admin.shell"), getContent("admin.content"), getSettings()]);
  const data = await readUrgentForAdmin();
  const contacts = [...data.contacts].sort((a, b) => a.sortOrder - b.sortOrder);
  const shown = contacts.filter((c) => hiddenReason(c) === null).length;
  const needing = contacts.filter((c) => c.isVisible && needsCheck(c, settings.contactCheckDays)).length;
  const checkedDates = contacts.filter((c) => c.lastVerifiedAt).map((c) => new Date(c.lastVerifiedAt!).getTime());
  const oldest = checkedDates.length === contacts.length && checkedDates.length ? dayShort(new Date(Math.min(...checkedDates))) : t.cards.never;
  const mood = await moodWeek();
  const activity = await recentActivity(["Urgent help"], 4);
  const editing = one("add") === "1" ? null : contacts.find((c) => c.id === one("edit"));
  const showForm = one("add") === "1" || !!editing;
  const f = t.form;

  return (
    <>
      <PageHead icon="alert" tone="red" title={t.title} subtitle={t.subtitle} />
      <Flash text={one("ok") ? shell.saved : ""} />
      <Flash text={one("err")} kind="error" />

      <div className="st-cards">
        <StatCard tone="blue" icon="phone" value={contacts.length} label={t.cards.contacts} href="/admin/urgent-help" link={shell.viewDetails} />
        <StatCard tone="green" icon="shieldCheck" value={oldest} label={t.cards.oldest} href="/admin/urgent-help" link={shell.viewDetails} />
        <StatCard tone="amber" icon="clock" value={needing} label={needing === 1 ? t.cards.needsOne : t.cards.needs} href="/admin/urgent-help" link={shell.viewDetails} />
        <StatCard tone="lavender" icon="frown" value={mood.by.OVERWHELMED} label={t.cards.overwhelmed} href="/admin/students" link={shell.viewDetails}
          extra={mood.overwhelmedChange !== null ? <span className={mood.overwhelmedChange <= 0 ? "st-up" : "st-down"}>{mood.overwhelmedChange <= 0 ? "↓" : "↑"} {Math.abs(mood.overwhelmedChange)}%</span> : null} />
      </div>

      <div className="st-grid" style={{ gridTemplateColumns: "minmax(0, 2.3fr) minmax(0, 1fr)" }}>
        <Panel icon="phone" title={t.contactsTitle} action={<Link href="/admin/urgent-help?add=1" className="st-btn"><Icon name="plus" />{t.add}</Link>}>
          <div className="st-table-wrap">
            <table className="st-table st-stack">
              <thead><tr><th>{t.columns.order}</th><th>{t.columns.icon}</th><th>{t.columns.name}</th><th>{t.columns.phone}</th><th>{t.columns.hours}</th><th>{t.columns.checked}</th><th>{t.columns.shown}</th><th>{t.columns.actions}</th></tr></thead>
              <tbody>
                {contacts.map((c, i) => {
                  const I = ICONS[c.iconKey];
                  const st = STYLES[c.iconStyle];
                  const reason = hiddenReason(c);
                  const stale = c.isVisible && needsCheck(c, settings.contactCheckDays);
                  return (
                    <tr key={c.id} className={c.id === editing?.id ? "is-selected" : undefined}>
                      <td data-label={t.columns.order}>
                        <span className="st-actions">
                          <form action={moveContact}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="dir" value="up" /><button className="st-btn st-btn-sm st-btn-outline" disabled={i === 0} aria-label="Move up"><Icon name="up" /></button></form>
                          <form action={moveContact}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="dir" value="down" /><button className="st-btn st-btn-sm st-btn-outline" disabled={i === contacts.length - 1} aria-label="Move down"><Icon name="down" /></button></form>
                        </span>
                      </td>
                      <td data-label={t.columns.icon}><span className="st-uicon" style={{ background: st.bg, color: st.color }}><I fill={st.fill ? "currentColor" : "none"} /></span></td>
                      <td data-label={t.columns.name}>
                        <strong>{c.title.replace(/\n/g, " ")}</strong>
                        {stale && <><br /><Pill kind="needs">{t.needsChecking}</Pill></>}
                        {reason && c.isVisible && <><br /><span className="st-muted">{fill(t.notShown, { reason })}</span></>}
                      </td>
                      <td data-label={t.columns.phone} className="nw">{c.actionType === "CALL" ? c.phone || "—" : c.href}</td>
                      <td data-label={t.columns.hours}>{c.hours}</td>
                      <td data-label={t.columns.checked} className={stale ? "nw st-amber" : "nw"}>{c.lastVerifiedAt ? day(new Date(c.lastVerifiedAt)) : t.never}</td>
                      <td data-label={t.columns.shown}>
                        <form action={toggleContact}><input type="hidden" name="id" value={c.id} />
                          <button className="st-switch-btn" aria-label={`${t.columns.shown}: ${c.title}`}><span className="st-toggle"><input type="checkbox" readOnly checked={c.isVisible && !reason} tabIndex={-1} /><span /></span></button>
                        </form>
                      </td>
                      <td data-label={t.columns.actions}>
                        <span className="st-actions">
                          <form action={markContactChecked}><input type="hidden" name="id" value={c.id} /><button className="st-btn st-btn-sm st-btn-good"><Icon name="check" />{t.checked}</button></form>
                          <Link href={`/admin/urgent-help?edit=${c.id}`} className="st-btn st-btn-sm st-btn-blue"><Icon name="pencil" />{t.edit}</Link>
                          <form action={deleteContact}><input type="hidden" name="id" value={c.id} /><ConfirmButton className="st-btn st-btn-sm st-btn-danger" message={fill(t.deleteConfirm, { name: c.title.replace(/\n/g, " ") })}><Icon name="trash" />{t.delete}</ConfirmButton></form>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="st-muted" style={{ padding: "0 4px" }}>{fill(t.summary, { n: contacts.length, shown })}</p>
        </Panel>

        {showForm ? (
          <Panel icon={editing ? "pencil" : "plus"} title={editing ? f.titleEdit : f.titleAdd}>
            <form action={saveContact} className="st-form">
              <input type="hidden" name="id" value={editing?.id ?? ""} />
              <label className="st-field stack">{f.name}<textarea name="title" rows={2} required maxLength={48} defaultValue={editing?.title ?? ""} /></label>
              <label className="st-field stack">{f.description}<textarea name="description" rows={2} maxLength={60} defaultValue={editing?.description ?? ""} /></label>
              <label className="st-field stack">{f.type}
                <select name="actionType" defaultValue={editing?.actionType ?? "CALL"}>
                  <option value="CALL">{f.types.CALL}</option><option value="LINK">{f.types.LINK}</option>
                </select>
              </label>
              <label className="st-field stack">{f.phone}<input name="phone" inputMode="tel" maxLength={20} defaultValue={editing?.phone ?? ""} /></label>
              <label className="st-field stack">{f.href}<input name="href" maxLength={200} defaultValue={editing?.href ?? ""} /></label>
              <label className="st-field stack">{f.buttonLabel}<input name="buttonLabel" required maxLength={24} defaultValue={editing?.buttonLabel ?? ""} /></label>
              <label className="st-field stack">{f.hours}<input name="hours" maxLength={30} defaultValue={editing?.hours ?? "24/7"} /></label>
              <label className="st-field stack">{f.icon}
                <select name="iconKey" defaultValue={editing?.iconKey ?? "phone"}>{ICON_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}</select>
              </label>
              <label className="st-field stack">{f.iconStyle}
                <select name="iconStyle" defaultValue={editing?.iconStyle ?? "blue"}>{ICON_STYLES.map((k) => <option key={k} value={k}>{k}</option>)}</select>
              </label>
              <label className="st-ed-bool"><span className="st-toggle"><input type="checkbox" name="isVisible" defaultChecked={editing?.isVisible ?? true} /><span /></span>{f.shown}</label>
              <div className="st-form-actions">
                <button type="submit" className="st-btn"><Icon name="check" />{f.save}</button>
                <Link href="/admin/urgent-help" className="st-btn st-btn-outline">{shell.cancel}</Link>
              </div>
            </form>
          </Panel>
        ) : (
          <Panel icon="eye" title={t.previewTitle}>
            <iframe src="/urgent-support" title={t.previewTitle} className="st-iframe" style={{ height: 520 }} />
            <p className="st-preview-note">{t.previewNote}</p>
          </Panel>
        )}
      </div>

      <div className="st-grid st-grid-3">
        <Panel icon="pencil" title={t.panelTextTitle} className="st-span-2">
          <ContentEditor initial={data.settings as never} template={SEED["urgent.support"].settings as never}
            words={{ save: shell.save, saved: shell.saved, add: content.add, removeItem: content.removeItem, moveUp: content.moveUp, moveDown: content.moveDown, upload: content.upload, uploadHint: content.uploadHint, uploading: content.uploading }}
            save={saveUrgentPanelText} upload={uploadImage} />
        </Panel>
        <div className="st-col">
          <Panel icon="clock" title={t.activityTitle}><ActivityList rows={activity} empty={shell.none} /></Panel>
          <Panel icon="shieldCheck" title={t.checklistTitle} tone="lavender">
            <Checklist items={t.checklist} />
            <Link href="/admin/guidelines" className="st-btn" style={{ justifySelf: "start" }}>{t.checklistLink} <Icon name="arrow" /></Link>
          </Panel>
        </div>
      </div>
    </>
  );
}
