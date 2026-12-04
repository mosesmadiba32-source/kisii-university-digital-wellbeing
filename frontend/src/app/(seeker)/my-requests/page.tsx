// /my-requests — the student's own requests and their status (never other people's).
import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/server/session";
import { refCode, day } from "@/lib/format";
import { getContent } from "@/lib/server/content";
import { SmallFooter } from "@/components/seeker/Footers";

export const instant = false; // per-student page, rendered at request time

export const metadata: Metadata = { title: "My Requests | Kisii University Digital Wellbeing" };

export default async function MyRequestsPage() {
  const user = await requireUser("/my-requests");
  const [r, book, footer, shell] = await Promise.all([getContent("seeker.requests"), getContent("seeker.book"), getContent("seeker.footer"), getContent("admin.shell")]);
  const rows = (await db
    .select({ id: schema.supportRequests.id, refNo: schema.supportRequests.refNo, kind: schema.supportRequests.kind, mode: schema.supportRequests.mode, status: schema.supportRequests.status, createdAt: schema.supportRequests.createdAt })
    .from(schema.supportRequests)
    .where(eq(schema.supportRequests.userId, user.id))
    .orderBy(desc(schema.supportRequests.createdAt))
    .all());
  return (
    <main>
      <div className="sk-formpage">
        <section className="sk-panel sk-form-panel">
          <h1 className="sk-h1">{r.title}</h1>
          <p className="sk-lead">{r.subtitle}</p>
          {rows.length === 0 ? (
            <p className="sk-empty">{r.empty}</p>
          ) : (
            <ul className="sk-reqs">
              {rows.map((x) => (
                <li key={x.id}>
                  <Link href={`/my-requests/${x.id}`} className="sk-req-link">
                    <strong>{book.kinds[x.kind]}</strong>
                    <span>{r.refLabel} {refCode(shell.refPrefix, x.refNo, x.createdAt)} · {book.modes[x.mode]}</span>
                    <span className={`sk-status sk-status-${x.status.toLowerCase()}`}>{r.status[x.status]}</span>
                    <time dateTime={x.createdAt.toISOString()}>{r.sentOn} {day(x.createdAt)}</time>
                    <span className="sk-req-open">{r.open} →</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/services/book" className="sk-btn sk-btn-grad">{r.newRequest}</Link>
        </section>
      </div>
      <SmallFooter f={footer} />
    </main>
  );
}
