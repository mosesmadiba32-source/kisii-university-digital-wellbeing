// src/lib/server/stats.ts — numbers for the admin and helper dashboards. Counts only: no student identity, no message text.
import "server-only";
import { and, eq, gte, inArray, isNull, lt, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { MOODS, REQUEST_KINDS } from "@/db/schema";

const DAY = 24 * 60 * 60 * 1000;
const R = schema.supportRequests;

export const count = async (where: ReturnType<typeof and>) => (await db.select({ n: sql<number>`count(*)` }).from(R).where(where).get())?.n ?? 0;

/** Not touched for 24 hours: still unassigned, or assigned but the helper has not replied. */
export function waitingWhere(now = Date.now()) {
  const old = new Date(now - DAY);
  return or(and(eq(R.status, "OPEN"), lt(R.createdAt, old)), and(eq(R.status, "ASSIGNED"), isNull(R.firstReplyAt), lt(R.assignedAt, old)));
}

export function startOfMonth(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - 3 * 60 * 60 * 1000); // Kenya is UTC+3
}

/** 8 weekly buckets ending today: labels W1..W8 and counts per request type. */
export async function weeklyRequests(weeks = 8, now = Date.now()) {
  const start = now - weeks * 7 * DAY;
  const rows = (await db.select({ kind: R.kind, createdAt: R.createdAt }).from(R).where(gte(R.createdAt, new Date(start))).all());
  const series = Object.fromEntries(REQUEST_KINDS.map((k) => [k, Array(weeks).fill(0) as number[]]));
  for (const r of rows) {
    const i = Math.min(weeks - 1, Math.floor((r.createdAt.getTime() - start) / (7 * DAY)));
    series[r.kind][i]++;
  }
  return { labels: Array.from({ length: weeks }, (_, i) => `W${i + 1}`), series };
}

export async function weeklyCounts(table: "users" | "subscribers", weeks = 8, now = Date.now()) {
  const start = now - weeks * 7 * DAY;
  const rows = table === "users"
    ? (await db.select({ at: schema.users.createdAt }).from(schema.users).where(and(eq(schema.users.role, "SEEKER"), gte(schema.users.createdAt, new Date(start)))).all())
    : (await db.select({ at: schema.subscribers.createdAt }).from(schema.subscribers).where(gte(schema.subscribers.createdAt, new Date(start))).all());
  const values = Array(weeks).fill(0) as number[];
  for (const r of rows) values[Math.min(weeks - 1, Math.floor((r.at.getTime() - start) / (7 * DAY)))]++;
  return { labels: Array.from({ length: weeks }, (_, i) => `W${i + 1}`), values };
}

/** Check-ins in the last 7 days per mood, and the change from the 7 days before. */
export async function moodWeek(now = Date.now()) {
  const from = new Date(now - 7 * DAY);
  const rows = (await db.select({ mood: schema.checkIns.mood, n: sql<number>`count(*)` }).from(schema.checkIns).where(gte(schema.checkIns.createdAt, from)).groupBy(schema.checkIns.mood).all());
  const by = Object.fromEntries(MOODS.map((m) => [m, 0])) as Record<(typeof MOODS)[number], number>;
  for (const r of rows) by[r.mood] = r.n;
  const total = Object.values(by).reduce((a, b) => a + b, 0);
  const prev = (await db.select({ n: sql<number>`count(*)` }).from(schema.checkIns)
    .where(and(gte(schema.checkIns.createdAt, new Date(now - 14 * DAY)), lt(schema.checkIns.createdAt, from))).get())?.n ?? 0;
  const prevOverwhelmed = (await db.select({ n: sql<number>`count(*)` }).from(schema.checkIns)
    .where(and(eq(schema.checkIns.mood, "OVERWHELMED"), gte(schema.checkIns.createdAt, new Date(now - 14 * DAY)), lt(schema.checkIns.createdAt, from))).get())?.n ?? 0;
  return { by, total, change: pct(total, prev), overwhelmedChange: pct(by.OVERWHELMED, prevOverwhelmed) };
}

/** Percentage change, or null when there is nothing to compare with. */
export function pct(now: number, before: number): number | null {
  if (before === 0) return null;
  return Math.round(((now - before) / before) * 100);
}

export const MOOD_COLORS: Record<(typeof MOODS)[number], string> = { GREAT: "#41DC8C", OKAY: "#3477FD", STRUGGLING: "#FDA331", OVERWHELMED: "#A747FC" };

export const ACTIVE = inArray(R.status, ["OPEN", "ASSIGNED", "IN_PROGRESS"]);

/** Requests where the student wrote last (the helper owes a reply). */
export async function waitingForReply(helperId: string) {
  return (await db.select({ id: R.id }).from(R)
    .where(and(eq(R.helperId, helperId), eq(R.status, "IN_PROGRESS"),
      sql`(select ${schema.requestMessages.sender} from ${schema.requestMessages} where ${schema.requestMessages.requestId} = ${R.id} order by ${schema.requestMessages.createdAt} desc limit 1) = 'STUDENT'`)).all()).length;
}

