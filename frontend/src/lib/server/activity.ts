// src/lib/server/activity.ts — reads the activity log and turns entries into short sentences.
import "server-only";
import { and, desc, eq, gte, inArray, isNotNull, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { getContent } from "./content";
import { ago } from "@/lib/format";

const AREA_ICON: Record<string, { icon: string; tone: string }> = {
  Requests: { icon: "file", tone: "blue" },
  Content: { icon: "pencil", tone: "purple" },
  "Urgent help": { icon: "alert", tone: "red" },
  Helpers: { icon: "userPlus", tone: "green" },
  Students: { icon: "lock", tone: "red" },
  Subscribers: { icon: "star", tone: "amber" },
  Settings: { icon: "settings", tone: "navy" },
  "Sign-in": { icon: "key", tone: "grey" },
};

export type ActivityRow = typeof schema.auditLog.$inferSelect & { actorName: string | null; actorRole: string | null };

export async function readActivity(where: SQL | undefined, limit: number, offset = 0): Promise<ActivityRow[]> {
  return (await db.select({ log: schema.auditLog, actorName: schema.users.displayName, actorRole: schema.users.role })
    .from(schema.auditLog).leftJoin(schema.users, eq(schema.users.id, schema.auditLog.actorId))
    .where(where).orderBy(desc(schema.auditLog.createdAt)).limit(limit).offset(offset).all())
    .map((r) => ({ ...r.log, actorName: r.actorRole === "SEEKER" ? null : r.actorName, actorRole: r.actorRole }));
}

export async function activitySentences(rows: ActivityRow[]) {
  const t = await getContent("admin.activity");
  const words = t.actions as Record<string, string>;
  return rows.map((r) => {
    const verb = words[r.action] ?? r.action;
    const who = r.actorName ?? (r.actorRole === "SEEKER" ? t.student : t.system);
    const text = r.actorName ? `${who} ${verb.toLowerCase()} ${r.label ?? ""}`.trim() : `${who}: ${verb.toLowerCase()} ${r.label ?? ""}`.trim();
    const style = AREA_ICON[r.area ?? ""] ?? { icon: "info", tone: "grey" };
    return { id: r.id, icon: style.icon, tone: style.tone, text, when: ago(r.createdAt) };
  });
}

/** Last n entries for one or more areas (the "Recent Activity" panels). */
export async function recentActivity(areas: string[] | null, n = 4) {
  const where = areas ? inArray(schema.auditLog.area, areas) : isNotNull(schema.auditLog.area); // entries from before the admin side have no area
  return activitySentences(await readActivity(where, n));
}

export const ACTIVITY_AREAS = ["Requests", "Helpers", "Content", "Urgent help", "Students", "Subscribers", "Settings", "Sign-in"];
const A = schema.auditLog;

/** Filters used by the Activity log page and its CSV export. */
export function activityWhere(sp: { who: string; area: string; range: string }): SQL {
  const w: SQL[] = [isNotNull(A.area)];
  if (sp.who === "system") w.push(sql`${A.actorId} is null`);
  else if (sp.who) w.push(eq(A.actorId, sp.who));
  if (ACTIVITY_AREAS.includes(sp.area)) w.push(eq(A.area, sp.area));
  const days = { "7": 7, "30": 30, "90": 90 }[sp.range];
  if (days) w.push(gte(A.createdAt, new Date(Date.now() - days * 864e5)));
  return and(...w)!;
}

