// /admin/content — edit every word, link and photo of the student site, landing page and popups.
import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/server/session";
import { contentUpdatedAt, getContent, SEED, type SeedKey } from "@/lib/server/content";
import { recentActivity } from "@/lib/server/activity";
import { dayTime, fill } from "@/lib/format";
import Icon from "@/components/staff/Icon";
import EditorWithPreview from "@/components/staff/EditorWithPreview";
import { ActivityList, Checklist, Panel, PageHead, Pill } from "@/components/staff/ui";
import { saveContent, uploadImage } from "../actions";

export const instant = false;
export const metadata: Metadata = { title: "Content | Admin | Kisii University Digital Wellbeing" };

type SP = Record<string, string | string[] | undefined>;

export default async function ContentPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole("ADMIN", "/admin/content");
  const sp = await searchParams;
  const [t, shell] = await Promise.all([getContent("admin.content"), getContent("admin.shell")]);
  const sections = t.sections as Record<string, { name: string; preview: string }>;
  const asked = typeof sp.key === "string" ? sp.key : t.tabs[0].key;
  const key = (asked in sections && asked in SEED ? asked : t.tabs[0].key) as SeedKey;
  const value = await getContent(key);
  const updated = await contentUpdatedAt();
  const activity = await recentActivity(["Content"], 5);
  const overview = t.tabs.map((x) => x.key);

  return (
    <>
      <PageHead icon="edit" title={t.title} subtitle={t.subtitle} />
      <nav className="st-tabs" aria-label={t.title}>
        {t.tabs.map((tab) => (
          <Link key={tab.key} href={`/admin/content?key=${tab.key}`} className={tab.key === key ? "is-active" : undefined}><Icon name={tab.icon} />{tab.label}</Link>
        ))}
      </nav>
      <form action="/admin/content" className="st-filters">
        <label htmlFor="more-key">{t.moreLabel}:</label>
        <select id="more-key" name="key" defaultValue={key} style={{ maxWidth: 420 }}>
          {Object.entries(sections).filter(([k]) => k in SEED).map(([k, v]) => <option key={k} value={k}>{v.name}</option>)}
        </select>
        <button type="submit" className="st-btn">{t.edit}</button>
      </form>

      <div className="st-grid st-grid-tips">
        <div className="st-col">
          <h2 className="st-ed-title">{fill(t.editorTitle, { name: sections[key].name })}</h2>
          <p className="st-muted">{t.editorHint}</p>
          <EditorWithPreview
            key={key}
            initial={value as never}
            template={SEED[key] as never}
            words={{ save: shell.save, saved: shell.saved, add: t.add, removeItem: t.removeItem, moveUp: t.moveUp, moveDown: t.moveDown, upload: t.upload, uploadHint: t.uploadHint, uploading: t.uploading }}
            save={saveContent.bind(null, key)}
            upload={uploadImage}
            previewPath={sections[key].preview}
            previewTitle={t.previewTitle}
            previewNote={t.previewNote}
            noPreview={shell.none}
          />
        </div>
        <aside className="st-tips">
          <h3><Icon name="info" />{t.tipsTitle}</h3>
          <Checklist items={t.tips} />
        </aside>
      </div>

      <div className="st-grid st-grid-3">
        <Panel icon="chart" title={t.overviewTitle}>
          <div className="st-table-wrap">
            <table className="st-table st-stack">
              <thead><tr><th>{t.columns.section}</th><th>{t.columns.updated}</th><th>{t.columns.status}</th><th>{t.columns.actions}</th></tr></thead>
              <tbody>
                {overview.map((k) => (
                  <tr key={k}>
                    <td data-label={t.columns.section}>{sections[k].name}</td>
                    <td data-label={t.columns.updated} className="nw">{updated[k] ? dayTime(updated[k]) : "—"}</td>
                    <td data-label={t.columns.status}>{updated[k] ? <Pill kind="published">{t.published}</Pill> : <Pill kind="seed">{t.notSaved}</Pill>}</td>
                    <td data-label={t.columns.actions}><Link href={`/admin/content?key=${k}`} className="st-btn st-btn-sm st-btn-blue"><Icon name="pencil" />{t.edit}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel icon="clock" title={t.activityTitle}><ActivityList rows={activity} empty={shell.none} /></Panel>
        <Panel icon="shieldCheck" title={t.guidelinesTitle} tone="lavender">
          <Checklist items={t.guidelines} />
          <Link href="/admin/guidelines" className="st-btn" style={{ justifySelf: "start" }}>{t.guidelinesLink} <Icon name="arrow" /></Link>
        </Panel>
      </div>
    </>
  );
}
