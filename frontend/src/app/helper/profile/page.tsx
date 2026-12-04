// /helper/profile — the helper's display name, photo and status.
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { AVAILABILITY } from "@/db/schema";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import Icon from "@/components/staff/Icon";
import CrestField from "@/components/staff/CrestField";
import { Flash, Panel, PageHead, Pill } from "@/components/staff/ui";
import { saveProfile, setAvailability, uploadOwnPhoto } from "../actions";

export const instant = false;
export const metadata: Metadata = { title: "My Profile | Helper | Kisii University Digital Wellbeing" };

export default async function HelperProfilePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireRole("HELPER", "/helper/profile");
  const sp = await searchParams;
  const [t, shell, content, dash] = await Promise.all([getContent("helper.profile"), getContent("admin.shell"), getContent("admin.content"), getContent("helper.dashboard")]);
  const self = (await db.select().from(schema.users).where(eq(schema.users.id, me.id)).get())!;
  return (
    <>
      <PageHead icon="user" title={t.title} subtitle={t.subtitle} />
      <Flash text={typeof sp.ok === "string" ? shell.saved : ""} />
      <Flash text={typeof sp.err === "string" ? sp.err : ""} kind="error" />
      <div className="st-grid st-grid-main">
        <Panel icon="user" title={t.title}>
          <form action={saveProfile} className="st-form">
            <label className="st-field">{t.name}<input name="name" defaultValue={self.displayName ?? ""} required minLength={2} maxLength={60} /></label>
            <div className="st-field">{t.photo}<CrestField name="photo" initial={self.photoUrl ?? "/brand/kisii-university-crest.png"} label={content.upload} hint={content.uploadHint} upload={uploadOwnPhoto} /></div>
            <div className="st-field">{t.role}<span>{self.helperType ? shell.helperTypes[self.helperType] : ""}</span></div>
            <div className="st-field">{t.email}<span>{self.staffEmail}</span></div>
            <div className="st-form-actions"><button type="submit" className="st-btn"><Icon name="check" />{t.save}</button></div>
          </form>
        </Panel>
        <Panel icon="pulse" title={dash.statusTitle}>
          <form action={setAvailability} className="st-status-choice">
            <input type="hidden" name="back" value="profile" />
            {AVAILABILITY.map((a) => (
              <button key={a} type="submit" name="availability" value={a} className={self.availability === a ? "is-on" : undefined} aria-pressed={self.availability === a}><Pill kind={a}>{shell.availability[a]}</Pill></button>
            ))}
          </form>
          <p className="st-muted">{dash.statusHint}</p>
        </Panel>
      </div>
    </>
  );
}
