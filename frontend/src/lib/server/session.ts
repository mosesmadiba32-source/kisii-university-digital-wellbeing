// src/lib/server/session.ts — server-side sessions in an HttpOnly cookie, role checks, activity log.
import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, gt, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import { randomToken, sha256 } from "./crypto";
import { getSettings } from "./settings";

export const SESSION_COOKIE = "kdw_session";

export type Role = "SEEKER" | "HELPER" | "ADMIN";
export type CurrentUser = { id: string; role: Role; blocked: boolean; displayName: string | null };

export async function createSession(userId: string): Promise<{ token: string; expires: Date }> {
  const { security } = await getSettings();
  const token = randomToken();
  const expires = new Date(Date.now() + security.sessionDays * 24 * 60 * 60 * 1000);
  (await db.insert(schema.sessions).values({ id: sha256(token), userId, expiresAt: expires }).run());
  return { token, expires };
}

export function sessionCookie(token: string, expires: Date) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires,
  };
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  await io(); // database read and current time below: request-time only (Cache Components)
  const row = (await db
    .select({ id: schema.users.id, role: schema.users.role, blockedAt: schema.users.blockedAt, displayName: schema.users.displayName, lastSeenAt: schema.users.lastSeenAt })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, sha256(token)), gt(schema.sessions.expiresAt, new Date())))
    .get());
  if (!row) return null;
  // "Last Active" on the admin Students page: updated at most once every 10 minutes.
  if (Date.now() - row.lastSeenAt.getTime() > 10 * 60 * 1000) {
    (await db.update(schema.users).set({ lastSeenAt: new Date() }).where(eq(schema.users.id, row.id)).run());
  }
  return { id: row.id, role: row.role, blocked: row.blockedAt !== null, displayName: row.displayName };
}

/** Where each role goes after signing in when no page was asked for. */
export const HOME_FOR: Record<Role, string> = { SEEKER: "/home", HELPER: "/helper", ADMIN: "/admin" };

/** Use at the top of every signed-in page and action. Any role may open student pages. */
export async function requireUser(nextPath = "/home"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/** Admin pages need ADMIN; helper pages need HELPER. Anyone else is sent to their own home page. */
export async function requireRole(role: "ADMIN" | "HELPER", nextPath: string): Promise<CurrentUser> {
  const user = await requireUser(nextPath);
  if (user.role !== role) redirect(HOME_FOR[user.role]);
  return user;
}

export async function destroySession(token: string | undefined) {
  if (token) (await db.delete(schema.sessions).where(eq(schema.sessions.id, sha256(token))).run());
}

export async function deleteExpiredSessions() {
  (await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date())).run());
}

export type AuditEntry = { area?: string; label?: string; before?: string | null; after?: string | null };

/** Adds one line to the activity log. Never pass message text or anything that identifies a student. */
export async function audit(actorId: string | null, action: string, target?: string, entry: AuditEntry = {}) {
  const cut = (v?: string | null) => (v == null ? null : v.length > 500 ? `${v.slice(0, 497)}...` : v);
  (await db.insert(schema.auditLog)
    .values({ actorId, action, target, area: entry.area ?? null, label: cut(entry.label), before: cut(entry.before), after: cut(entry.after) })
    .run());
}

/** Only allow redirects to our own pages. Empty means "decide by role". */
export function safeNext(next: string | null | undefined, role: Role = "SEEKER"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/api/") || next === "/") return HOME_FOR[role];
  return next;
}
