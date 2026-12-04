// /helper/requests/<id> — one request assigned to this helper: details, private conversation, accept, session, close, return.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { readConversation, refOf } from "@/lib/server/requests";
import { dayTime, studentCode, nowMs } from "@/lib/format";
import Icon from "@/components/staff/Icon";
import ThreadForm from "@/components/seeker/ThreadForm";
import ConfirmButton from "@/components/ui/ConfirmButton";
import { Flash, Panel, PageHead, Pill } from "@/components/staff/ui";
import { acceptRequest, closeRequest, returnToAdmin, sendHelperMessage, setSession } from "../../actions";

export const instant = false;
export const metadata: Metadata = { title: "Request | Helper | Kisii University Digital Wellbeing" };

export default async function HelperRequestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const me = await requireRole("HELPER", `/helper/requests/${id}`);
  const sp = await searchParams;
  const r = (await db.select().from(schema.supportRequests).where(and(eq(schema.supportRequests.id, id), eq(schema.supportRequests.helperId, me.id))).get());
  if (!r) notFound(); // not assigned to this helper: it does not exist for them
  const [t, shell, book] = await Promise.all([getContent("helper.request"), getContent("admin.shell"), getContent("seeker.book")]);
  const student = (await db.select({ hash: schema.users.subjectHash }).from(schema.users).where(eq(schema.users.id, r.userId)).get());
  const { first, messages } = await readConversation(r);
  const ref = await refOf(r);
  const open = r.status !== "CLOSED" && r.status !== "CANCELLED";
  const kenyaNow = new Date(nowMs() + 3 * 3600e3).toISOString().slice(0, 16);

  return (
    <>
      <Link href="/helper/requests" className="st-link"><Icon name="arrow" className="st-flip" />{t.back}</Link>
      <PageHead icon="message" title={ref} subtitle={`${book.kinds[r.kind]} · ${book.modes[r.mode]}`} />
      <Flash text={typeof sp.ok === "string" ? shell.saved : ""} />
      <Flash text={typeof sp.err === "string" ? sp.err : ""} kind="error" />

      <div className="st-grid st-grid-main">
        <Panel icon="message" title={t.conversationTitle}>
          <ol className="st-msgs">
            <li className="st-msg st-msg-them"><span className="st-msg-who">{t.firstMessage} · {dayTime(r.createdAt)}</span><p>{first || t.noFirstMessage}</p></li>
            {messages.map((m) => (
              <li key={m.id} className={`st-msg ${m.sender === "HELPER" ? "st-msg-me" : "st-msg-them"}`}>
                <span className="st-msg-who">{m.sender === "HELPER" ? t.you : t.student} · {dayTime(m.createdAt)}</span>
                <p>{m.text}</p>
              </li>
            ))}
          </ol>
          {open ? <ThreadForm action={sendHelperMessage.bind(null, r.id)} placeholder={t.replyPlaceholder} send={t.send} className="st-reply" />
            : <p className="st-muted">{t.closedNote}</p>}
        </Panel>

        <div className="st-col">
          <Panel icon="info" title={t.detailsTitle}>
            <dl className="st-dl">
              <dt>{t.details.student}</dt><dd>{student ? studentCode(student.hash) : "—"}</dd>
              <dt>{t.details.type}</dt><dd>{book.kinds[r.kind]}</dd>
              <dt>{t.details.meeting}</dt><dd>{book.modes[r.mode]}</dd>
              <dt>{t.details.preferred}</dt><dd>{r.preferredTime}</dd>
              <dt>{t.details.received}</dt><dd>{dayTime(r.createdAt)}</dd>
              <dt>{t.details.status}</dt><dd><Pill kind={r.status}>{shell.statuses[r.status]}</Pill></dd>
              <dt>{t.details.session}</dt><dd>{r.sessionAt ? `${dayTime(r.sessionAt)} · ${r.sessionNote}` : "—"}</dd>
            </dl>
            {r.status === "ASSIGNED" && (
              <form action={acceptRequest.bind(null, r.id)} className="st-form">
                <p className="st-muted">{t.acceptHint}</p>
                <button type="submit" className="st-btn"><Icon name="check" />{t.accept}</button>
              </form>
            )}
          </Panel>

          {open && (
            <Panel icon="calendar" title={t.sessionTitle}>
              <form action={setSession.bind(null, r.id)} className="st-form">
                <label className="st-field stack">{t.sessionDate}<input type="datetime-local" name="when" required min={kenyaNow} /></label>
                <label className="st-field stack">{t.sessionNote}<input name="note" required minLength={2} maxLength={120} defaultValue={r.sessionNote ?? ""} /></label>
                <button type="submit" className="st-btn" style={{ justifySelf: "start" }}><Icon name="calendar" />{t.sessionSave}</button>
              </form>
            </Panel>
          )}

          {open && (
            <Panel icon="checkCircle" title={t.closeTitle}>
              <div className="st-form-actions">
                <form action={closeRequest.bind(null, r.id)}><ConfirmButton className="st-btn st-btn-red" message={t.closeConfirm}><Icon name="checkCircle" />{t.close}</ConfirmButton></form>
                <form action={returnToAdmin.bind(null, r.id)}><ConfirmButton className="st-btn st-btn-outline" message={t.returnConfirm}>{t.returnAdmin}</ConfirmButton></form>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
