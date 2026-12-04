// /helper/requests — the helper's own requests (active or closed). Other helpers' requests are never listed.
import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { dayTime, refCode } from "@/lib/format";
import { Panel, PageHead, Pill } from "@/components/staff/ui";

export const instant = false;
export const metadata: Metadata = { title: "My Requests | Helper | Kisii University Digital Wellbeing" };

export default async function HelperRequestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const me = await requireRole("HELPER", "/helper/requests");
  const sp = await searchParams;
  const tab = sp.tab === "closed" ? "closed" : "active";
  const [t, shell, book] = await Promise.all([getContent("helper.requests"), getContent("admin.shell"), getContent("seeker.book")]);
  const R = schema.supportRequests;
  const rows = (await db.select().from(R)
    .where(and(eq(R.helperId, me.id), inArray(R.status, tab === "closed" ? ["CLOSED", "CANCELLED"] : ["ASSIGNED", "IN_PROGRESS"])))
    .orderBy(desc(R.updatedAt)).limit(200).all());
  return (
    <>
      <PageHead icon="mail" title={t.title} subtitle={t.subtitle} />
      <nav className="st-tabs">
        <Link href="/helper/requests" className={tab === "active" ? "is-active" : undefined}>{t.tabs.active}</Link>
        <Link href="/helper/requests?tab=closed" className={tab === "closed" ? "is-active" : undefined}>{t.tabs.closed}</Link>
      </nav>
      <Panel icon="list" title={t.tabs[tab]}>
        <div className="st-table-wrap">
          <table className="st-table st-stack">
            <thead><tr><th>{t.columns.ref}</th><th>{t.columns.type}</th><th>{t.columns.mode}</th><th>{t.columns.preferred}</th><th>{t.columns.received}</th><th>{t.columns.status}</th><th>{t.columns.action}</th></tr></thead>
            <tbody>
              {rows.length === 0 && <tr className="st-empty-row"><td colSpan={7}>{t.empty}</td></tr>}
              {rows.map((r) => (
                <tr key={r.id}>
                  <td data-label={t.columns.ref} className="nw">{refCode(shell.refPrefix, r.refNo, r.createdAt)}</td>
                  <td data-label={t.columns.type}>{r.kind === "URGENT_CALLBACK" ? <Pill kind="urgent">{book.kinds[r.kind]}</Pill> : book.kinds[r.kind]}</td>
                  <td data-label={t.columns.mode}>{book.modes[r.mode]}</td>
                  <td data-label={t.columns.preferred}>{r.preferredTime}</td>
                  <td data-label={t.columns.received} className="nw">{dayTime(r.createdAt)}</td>
                  <td data-label={t.columns.status}><Pill kind={r.status}>{shell.statuses[r.status]}</Pill></td>
                  <td data-label={t.columns.action}><Link href={`/helper/requests/${r.id}`} className="st-btn st-btn-sm">{t.open}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
