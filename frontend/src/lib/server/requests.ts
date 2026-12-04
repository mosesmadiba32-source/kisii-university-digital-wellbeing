// src/lib/server/requests.ts — shared rules for support requests, messages and notifications.
import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { decrypt } from "./crypto";
import { fill, refCode } from "@/lib/format";
import { getContent } from "./content";

export type RequestRow = typeof schema.supportRequests.$inferSelect;

/** Next free reference number (1001, 1002, …). SQLite runs one write at a time, so numbers never repeat. */
export async function nextRefNo(): Promise<number> {
  const r = (await db.select({ m: sql<number>`coalesce(max(${schema.supportRequests.refNo}), 1000)` }).from(schema.supportRequests).get());
  return Math.max(1000, r?.m ?? 1000) + 1;
}

export async function refOf(r: Pick<RequestRow, "refNo" | "createdAt">): Promise<string> {
  const shell = await getContent("admin.shell");
  return refCode(shell.refPrefix, r.refNo, r.createdAt);
}

export async function notify(userIds: string[], title: string, body: string, href: string | null) {
  const ids = [...new Set(userIds.filter(Boolean))];
  if (ids.length === 0) return;
  (await db.insert(schema.notifications).values(ids.map((userId) => ({ userId, title, body, href }))).run());
}

export async function adminIds(): Promise<string[]> {
  return (await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.role, "ADMIN")).all()).map((u) => u.id);
}

export async function notifyText(key: keyof Awaited<ReturnType<typeof getContent<"notify">>>, vars: Record<string, string | number> = {}) {
  const n = await getContent("notify");
  return fill(n[key], vars);
}

/** Text of a request's first message and its conversation. Call ONLY after checking the reader is the student or the assigned helper. */
export async function readConversation(r: RequestRow) {
  const first = r.messageCipher ? safeDecrypt(r.messageCipher) : "";
  const messages = (await db.select().from(schema.requestMessages).where(eq(schema.requestMessages.requestId, r.id)).orderBy(schema.requestMessages.createdAt).all())
    .map((m) => ({ id: m.id, sender: m.sender, createdAt: m.createdAt, text: safeDecrypt(m.bodyCipher) }));
  return { first, messages };
}

function safeDecrypt(cipher: string): string {
  try {
    return decrypt(cipher);
  } catch {
    return "[This message could not be opened: the data key on the server has changed.]";
  }
}

/** Messages sent by this user in the last hour (rate limit). */
export async function messagesLastHour(userId: string): Promise<number> {
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  return (await db.select({ n: sql<number>`count(*)` }).from(schema.requestMessages)
    .where(and(eq(schema.requestMessages.senderId, userId), sql`${schema.requestMessages.createdAt} > ${hourAgo.getTime()}`)).get())?.n ?? 0;
}

export const ACTIVE_STATUSES = ["OPEN", "ASSIGNED", "IN_PROGRESS"] as const;

export async function openCountsByHelper(): Promise<Map<string, number>> {
  const rows = (await db.select({ helperId: schema.supportRequests.helperId, n: sql<number>`count(*)` }).from(schema.supportRequests)
    .where(inArray(schema.supportRequests.status, ["ASSIGNED", "IN_PROGRESS"])).groupBy(schema.supportRequests.helperId).all());
  return new Map(rows.filter((r) => r.helperId).map((r) => [r.helperId!, r.n]));
}
