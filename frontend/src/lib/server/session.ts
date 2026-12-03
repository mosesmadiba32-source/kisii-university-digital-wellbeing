// src/lib/server/session.ts — server-side sessions in an HttpOnly cookie.
import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { randomToken, sha256 } from "./crypto";

export const SESSION_COOKIE = "kdw_session";
const SESSION_DAYS = 7;

export type CurrentUser = { id: string; role: "SEEKER" | "HELPER" | "ADMIN" };

export async function createSession(userId: string): Promise<{ token: string; expires: Date }> {
  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  db.insert(schema.sessions).values({ id: sha256(token), userId, expiresAt: expires }).run();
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
  const row = db
    .select({ id: schema.users.id, role: schema.users.role })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, sha256(token)), gt(schema.sessions.expiresAt, new Date())))
    .get();
  return row ?? null;
}

/** Use at the top of every signed-in page and action. */
export async function requireUser(nextPath = "/home"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(nextPath)}`);
  return user;
}

export async function destroySession(token: string | undefined) {
  if (token) db.delete(schema.sessions).where(eq(schema.sessions.id, sha256(token))).run();
}

export function audit(actorId: string | null, action: string, target?: string) {
  db.insert(schema.auditLog).values({ actorId, action, target }).run();
}

/** Only allow redirects to our own pages. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/api/")) return "/home";
  return next;
}
