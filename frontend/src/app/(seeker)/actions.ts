// src/app/(seeker)/actions.ts — everything a signed-in student can save.
"use server";

import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { io, revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { MOODS, REQUEST_KINDS, REQUEST_MODES } from "@/db/schema";
import { encrypt } from "@/lib/server/crypto";
import { audit, requireUser } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";

type Mood = (typeof MOODS)[number];

/** Saves today's Quick Check-In and returns where to guide the student. */
export async function saveCheckIn(mood: string) {
  const user = await requireUser();
  if (!MOODS.includes(mood as Mood)) return { ok: false as const };
  db.insert(schema.checkIns).values({ userId: user.id, mood: mood as Mood }).run();
  const home = await getContent("seeker.home");
  const g = home.checkIn.guidance[mood as Mood];
  return { ok: true as const, ...g };
}

export type RequestState = { error?: string; field?: string };

const MAX_REQUESTS_PER_HOUR = 5;

/** Book a Session / Get Help Now form. Message text is encrypted before it is stored. */
export async function createSupportRequest(_prev: RequestState, form: FormData): Promise<RequestState> {
  const user = await requireUser("/services/book");
  const c = await getContent("seeker.book");
  const kind = String(form.get("kind") ?? "");
  const mode = String(form.get("mode") ?? "");
  const preferredTime = String(form.get("preferredTime") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();

  if (!REQUEST_KINDS.includes(kind as never)) return { error: c.errors.kind, field: "kind" };
  if (!REQUEST_MODES.includes(mode as never)) return { error: c.errors.mode, field: "mode" };
  if (preferredTime.length < 2 || preferredTime.length > 120) return { error: c.errors.time, field: "preferredTime" };
  if (message.length > 2000) return { error: c.errors.message, field: "message" };

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recent = db
    .select({ n: sql<number>`count(*)` })
    .from(schema.supportRequests)
    .where(and(eq(schema.supportRequests.userId, user.id), gt(schema.supportRequests.createdAt, hourAgo)))
    .get();
  if ((recent?.n ?? 0) >= MAX_REQUESTS_PER_HOUR) return { error: c.errors.rate };

  const created = db
    .insert(schema.supportRequests)
    .values({
      userId: user.id,
      kind: kind as (typeof REQUEST_KINDS)[number],
      mode: mode as (typeof REQUEST_MODES)[number],
      preferredTime,
      messageCipher: encrypt(message),
    })
    .returning({ id: schema.supportRequests.id })
    .get();

  const n = await getContent("seeker.notifications");
  db.insert(schema.notifications).values({ userId: user.id, title: n.requestReceivedTitle, body: n.requestReceivedBody, href: "/my-requests" }).run();
  audit(user.id, "request.create", created.id);
  revalidatePath("/", "layout");
  redirect("/services/book?sent=1");
}

export async function markNotificationsRead() {
  const user = await requireUser();
  db.update(schema.notifications)
    .set({ readAt: new Date() })
    .where(and(eq(schema.notifications.userId, user.id), isNull(schema.notifications.readAt)))
    .run();
  revalidatePath("/", "layout");
}

export type SubscribeState = { ok?: boolean; error?: string };

/** Footer "Stay Updated". Stored only with the consent tick, never linked to the account. */
export async function subscribe(_prev: SubscribeState, form: FormData): Promise<SubscribeState> {
  await requireUser();
  const f = await getContent("seeker.footer");
  if (!f.updatesEnabled) return { error: "Disabled" };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (form.get("consent") !== "on") return { error: f.updatesConsent };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { error: f.updatesPlaceholder };
  db.insert(schema.subscribers).values({ email }).onConflictDoNothing().run();
  return { ok: true };
}

export async function latestNotifications(userId: string) {
  await io();
  return db
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, userId))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(10)
    .all();
}
