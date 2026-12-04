// GET /admin/students/export — CSV of totals only (sign-ups, active students, check-ins per mood per week). No per-student rows.
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser, audit } from "@/lib/server/session";
import { MOODS } from "@/db/schema";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new Response("Not found", { status: 404 });
  const DAY = 864e5, now = Date.now();
  const lines = [["Week starting", "New students", "Students who checked in", ...MOODS.map((m) => `Check-ins ${m}`)].join(",")];
  for (let w = 11; w >= 0; w--) {
    const from = new Date(now - (w + 1) * 7 * DAY), to = new Date(now - w * 7 * DAY);
    const U = schema.users, C = schema.checkIns;
    const created = (await db.select({ n: sql<number>`count(*)` }).from(U).where(and(eq(U.role, "SEEKER"), gte(U.createdAt, from), lt(U.createdAt, to))).get())?.n ?? 0;
    const active = (await db.select({ n: sql<number>`count(distinct ${C.userId})` }).from(C).where(and(gte(C.createdAt, from), lt(C.createdAt, to))).get())?.n ?? 0;
    const moods = await Promise.all(MOODS.map(async (m) => (await db.select({ n: sql<number>`count(*)` }).from(C).where(and(eq(C.mood, m), gte(C.createdAt, from), lt(C.createdAt, to))).get())?.n ?? 0));
    lines.push([from.toISOString().slice(0, 10), created, active, ...moods].join(","));
  }
  await audit(user.id, "export", undefined, { area: "Students", label: "Totals exported" });
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="student-totals.csv"', "Cache-Control": "no-store" } });
}
