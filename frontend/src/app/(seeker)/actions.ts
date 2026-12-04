// src/app/(seeker)/actions.ts — everything a signed-in student can save.
"use server";

import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { io, revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { MOODS, REQUEST_KINDS, REQUEST_MODES } from "@/db/schema";
import { encrypt } from "@/lib/server/crypto";
import { audit, requireUser } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { getSettings } from "@/lib/server/settings";
import { adminIds, messagesLastHour, nextRefNo, notify, notifyText, refOf } from "@/lib/server/requests";

type Mood = (typeof MOODS)[number];

/** Saves today's Quick Check-In and returns where to guide the student. */
export async function saveCheckIn(mood: string) {
  const user = await requireUser();
  if (!MOODS.includes(mood as Mood)) return { ok: false as const };
  (await db.insert(schema.checkIns).values({ userId: user.id, mood: mood as Mood }).run());
  const home = await getContent("seeker.home");
  const g = home.checkIn.guidance[mood as Mood];
  return { ok: true as const, ...g };
}

export type RequestState = { error?: string; field?: string };

/** Book a Session / Get Help Now form. Message text is encrypted before it is stored. */
export async function createSupportRequest(_prev: RequestState, form: FormData): Promise<RequestState> {
  const user = await requireUser("/services/book");
  const c = await getContent("seeker.book");
  if (user.blocked) return { error: c.errors.blocked };
  const kind = String(form.get("kind") ?? "");
  const mode = String(form.get("mode") ?? "");
  const preferredTime = String(form.get("preferredTime") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();

  if (!REQUEST_KINDS.includes(kind as never)) return { error: c.errors.kind, field: "kind" };
  if (!REQUEST_MODES.includes(mode as never)) return { error: c.errors.mode, field: "mode" };
  if (preferredTime.length < 2 || preferredTime.length > 120) return { error: c.errors.time, field: "preferredTime" };
  if (message.length > 2000) return { error: c.errors.message, field: "message" };

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recent = (await db
    .select({ n: sql<number>`count(*)` })
    .from(schema.supportRequests)
    .where(and(eq(schema.supportRequests.userId, user.id), gt(schema.supportRequests.createdAt, hourAgo)))
    .get());
  const { security } = await getSettings();
  if ((recent?.n ?? 0) >= security.requestsPerHour) return { error: c.errors.rate };

  const created = (await db
    .insert(schema.supportRequests)
    .values({
      userId: user.id,
      kind: kind as (typeof REQUEST_KINDS)[number],
      mode: mode as (typeof REQUEST_MODES)[number],
      preferredTime,
      messageCipher: encrypt(message),
      refNo: await nextRefNo(),
    })
    .returning()
    .get());

  const ref = await refOf(created);
  const n = await getContent("seeker.notifications");
  await notify([user.id], n.requestReceivedTitle, n.requestReceivedBody, `/my-requests/${created.id}`);
  const urgent = created.kind === "URGENT_CALLBACK";
  await notify(await adminIds(), await notifyText(urgent ? "adminUrgent" : "adminNewRequest", { ref }),
    await notifyText("adminNewRequestBody", { type: c.kinds[created.kind] }), `/admin/requests?ref=${created.refNo}`);
  await audit(null, "request.create", created.id, { area: "Requests", label: ref, after: c.kinds[created.kind] });
  revalidatePath("/", "layout");
  redirect("/services/book?sent=1");
}

export async function markNotificationsRead() {
  const user = await requireUser();
  (await db.update(schema.notifications)
    .set({ readAt: new Date() })
    .where(and(eq(schema.notifications.userId, user.id), isNull(schema.notifications.readAt)))
    .run());
  revalidatePath("/", "layout");
}

export type SubscribeState = { ok?: boolean; error?: string };

/** Footer "Stay Updated". Stored only with the consent tick, never linked to the account. */
export async function subscribe(_prev: SubscribeState, form: FormData): Promise<SubscribeState> {
  await requireUser();
  const source = String(form.get("source") ?? "").slice(0, 40) || "Home page";
  const f = await getContent("seeker.footer");
  if (!f.updatesEnabled) return { error: "Disabled" };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (form.get("consent") !== "on") return { error: f.updatesConsent };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { error: f.updatesPlaceholder };
  (await db.insert(schema.subscribers)
    .values({ email, source, token: randomBytes(16).toString("hex") })
    .onConflictDoUpdate({ target: schema.subscribers.email, set: { status: "SUBSCRIBED", unsubscribedAt: null } })
    .run());
  return { ok: true };
}

export type ThreadState = { error?: string };

/** Student writes on their own request. The text is encrypted; the assigned helper is notified. */
export async function sendStudentMessage(requestId: string, _prev: ThreadState, form: FormData): Promise<ThreadState> {
  const user = await requireUser(`/my-requests/${requestId}`);
  const t = await getContent("seeker.thread");
  const r = (await db.select().from(schema.supportRequests).where(and(eq(schema.supportRequests.id, requestId), eq(schema.supportRequests.userId, user.id))).get());
  if (!r) return { error: t.errors.state };
  if (user.blocked) return { error: t.errors.blocked };
  if (r.status === "CLOSED" || r.status === "CANCELLED") return { error: t.errors.state };
  const text = String(form.get("text") ?? "").trim();
  if (text.length < 1 || text.length > 2000) return { error: t.errors.text };
  const { security } = await getSettings();
  if (await messagesLastHour(user.id) >= security.messagesPerHour) return { error: t.errors.rate };
  (await db.insert(schema.requestMessages).values({ requestId, sender: "STUDENT", senderId: user.id, bodyCipher: encrypt(text) }).run());
  (await db.update(schema.supportRequests).set({ updatedAt: new Date() }).where(eq(schema.supportRequests.id, requestId)).run());
  if (r.helperId) await notify([r.helperId], await notifyText("helperMessage", { ref: await refOf(r) }), "", `/helper/requests/${r.id}`);
  revalidatePath(`/my-requests/${requestId}`);
  return {};
}

/** Student cancels their own request while it is still open. */
export async function cancelRequest(requestId: string) {
  const user = await requireUser(`/my-requests/${requestId}`);
  const r = (await db.select().from(schema.supportRequests).where(and(eq(schema.supportRequests.id, requestId), eq(schema.supportRequests.userId, user.id))).get());
  if (!r || r.status === "CLOSED" || r.status === "CANCELLED") return;
  (await db.update(schema.supportRequests).set({ status: "CANCELLED", closedAt: new Date(), updatedAt: new Date() }).where(eq(schema.supportRequests.id, r.id)).run());
  const ref = await refOf(r);
  if (r.helperId) await notify([r.helperId], await notifyText("helperCancelled", { ref }), "", `/helper/requests/${r.id}`);
  await audit(null, "request.cancel", r.id, { area: "Requests", label: ref, before: r.status, after: "CANCELLED" });
  revalidatePath(`/my-requests/${requestId}`);
}

export async function latestNotifications(userId: string) {
  await io();
  return (await db
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, userId))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(10)
    .all());
}
