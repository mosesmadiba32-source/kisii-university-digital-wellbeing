// /my-requests/<id> — one of the student's own requests: status, helper, session and the private conversation.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { readConversation, refOf } from "@/lib/server/requests";
import { dayTime, fill } from "@/lib/format";
import { SmallFooter } from "@/components/seeker/Footers";
import ThreadForm from "@/components/seeker/ThreadForm";
import ConfirmButton from "@/components/ui/ConfirmButton";
import { cancelRequest, sendStudentMessage } from "../../actions";

export const instant = false; // per-student page, rendered at request time

export const metadata: Metadata = { title: "My Request | Kisii University Digital Wellbeing" };

export default async function RequestThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/my-requests/${id}`);
  const r = (await db.select().from(schema.supportRequests).where(and(eq(schema.supportRequests.id, id), eq(schema.supportRequests.userId, user.id))).get());
  if (!r) notFound(); // also hides other students' requests
  const [t, req, book, footer] = await Promise.all([getContent("seeker.thread"), getContent("seeker.requests"), getContent("seeker.book"), getContent("seeker.footer")]);
  const helper = r.helperId ? (await db.select({ name: schema.users.displayName, photo: schema.users.photoUrl }).from(schema.users).where(eq(schema.users.id, r.helperId)).get()) : undefined;
  const { first, messages } = await readConversation(r);
  const ref = await refOf(r);
  const open = r.status !== "CLOSED" && r.status !== "CANCELLED";

  return (
    <main>
      <div className="sk-formpage">
        <section className="sk-panel sk-form-panel sk-thread">
          <Link href="/my-requests" className="sk-back">← {t.back}</Link>
          <h1 className="sk-h1">{fill(t.title, { ref })}</h1>
          <dl className="sk-thread-meta">
            <div><dt>{t.status}</dt><dd><span className={`sk-status sk-status-${r.status.toLowerCase()}`}>{req.status[r.status]}</span></dd></div>
            <div><dt>{t.helper}</dt><dd>{helper?.name ?? t.noHelper}</dd></div>
            <div><dt>{t.session}</dt><dd>{r.sessionAt ? `${dayTime(r.sessionAt)} · ${r.sessionNote ?? ""}` : t.noSession}</dd></div>
            <div><dt>{book.kindLabel}</dt><dd>{book.kinds[r.kind]} · {book.modes[r.mode]}</dd></div>
          </dl>
          <p className="sk-thread-privacy">🔒 {t.privacy}</p>
          <ol className="sk-msgs">
            <li className="sk-msg sk-msg-me">
              <span className="sk-msg-who">{t.firstMessage} · {dayTime(r.createdAt)}</span>
              <p>{first || t.noFirstMessage}</p>
            </li>
            {messages.map((m) => (
              <li key={m.id} className={`sk-msg ${m.sender === "STUDENT" ? "sk-msg-me" : "sk-msg-them"}`}>
                <span className="sk-msg-who">{m.sender === "STUDENT" ? t.you : helper?.name ?? ""} · {dayTime(m.createdAt)}</span>
                <p>{m.text}</p>
              </li>
            ))}
          </ol>
          {open ? (
            <>
              <ThreadForm action={sendStudentMessage.bind(null, r.id)} placeholder={t.replyPlaceholder} send={t.send} />
              <form action={cancelRequest.bind(null, r.id)} className="sk-thread-cancel">
                <ConfirmButton className="sk-linkbtn" message={t.cancelConfirm}>{t.cancel}</ConfirmButton>
              </form>
            </>
          ) : (
            <p className="sk-empty">{t.closedNote}</p>
          )}
        </section>
      </div>
      <SmallFooter f={footer} />
    </main>
  );
}
