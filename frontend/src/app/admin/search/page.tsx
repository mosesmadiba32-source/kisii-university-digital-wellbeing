// /admin/search?q= — finds requests by code, helpers by name and content sections by name.
import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, like } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { dayTime, fill, refCode } from "@/lib/format";
import { Panel, PageHead, Pill } from "@/components/staff/ui";

export const instant = false;
export const metadata: Metadata = { title: "Search | Admin | Kisii University Digital Wellbeing" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole("ADMIN", "/admin/search");
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim().slice(0, 80);
  const [t, shell, content, book] = await Promise.all([getContent("admin.search"), getContent("admin.shell"), getContent("admin.content"), getContent("seeker.book")]);
  const num = Number(q.replace(/.*-/, ""));
  const requests = Number.isInteger(num) && num > 0 ? (await db.select().from(schema.supportRequests).where(eq(schema.supportRequests.refNo, num)).all()) : [];
  const term = q.toLowerCase().replace(/[%_]/g, "");
  const helpers = term.length >= 2 ? (await db.select().from(schema.users).where(and(eq(schema.users.role, "HELPER"), like(schema.users.displayName, `%${term}%`))).all()) : [];
  const sections = term.length >= 2 ? Object.entries(content.sections as Record<string, { name: string }>).filter(([, v]) => v.name.toLowerCase().includes(term)) : [];
  const nothing = requests.length + helpers.length + sections.length === 0;
  return (
    <>
      <PageHead icon="search" title={t.title} subtitle={fill(t.subtitle, { q })} />
      {nothing && <p className="st-muted">{t.nothing}</p>}
      {requests.length > 0 && (
        <Panel icon="mail" title={t.requests}>
          <ul className="st-people">{requests.map((r) => (
            <li key={r.id}><div><strong>{refCode(shell.refPrefix, r.refNo, r.createdAt)}</strong><span>{book.kinds[r.kind]} · {dayTime(r.createdAt)}</span></div>
              <Pill kind={r.status}>{shell.statuses[r.status]}</Pill><Link className="st-btn st-btn-sm" href={`/admin/requests?ref=${r.refNo}&range=all`}>Open</Link></li>
          ))}</ul>
        </Panel>
      )}
      {helpers.length > 0 && (
        <Panel icon="users" title={t.helpers}>
          <ul className="st-people">{helpers.map((h) => (
            <li key={h.id}><span className="st-face-empty">{(h.displayName ?? "?").charAt(0)}</span><div><strong>{h.displayName}</strong><span>{h.helperType ? shell.helperTypes[h.helperType] : ""}</span></div>
              <Link className="st-btn st-btn-sm" href={`/admin/helpers?view=${h.id}`}>Open</Link></li>
          ))}</ul>
        </Panel>
      )}
      {sections.length > 0 && (
        <Panel icon="edit" title={t.content}>
          <ul className="st-people">{sections.map(([k, v]) => (
            <li key={k}><div><strong>{v.name}</strong></div><Link className="st-btn st-btn-sm" href={`/admin/content?key=${k}`}>Open</Link></li>
          ))}</ul>
        </Panel>
      )}
    </>
  );
}
