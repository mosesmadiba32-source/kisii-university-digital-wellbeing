// src/lib/server/users.ts — find or create a user after a successful login.
import "server-only";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { subjectHash } from "./crypto";
import type { Role } from "./session";

/** Main admins come from ADMIN_EMAILS in .env.local. They cannot be removed from the admin pages. */
export function mainAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
}

/**
 * email is used ONLY to check ADMIN_EMAILS and staff invites. For students it is never stored.
 * A staff invite is used once: the first Google sign-in with that email before it expires.
 */
export function upsertUser(provider: string, subject: string, email: string | null): { id: string; role: Role } {
  const hash = subjectHash(provider, subject);
  const lower = email?.toLowerCase() ?? null;
  const existing = db.select().from(schema.users).where(eq(schema.users.subjectHash, hash)).get();

  if (lower && mainAdminEmails().includes(lower)) {
    const values = { role: "ADMIN" as const, staffEmail: lower, displayName: existing?.displayName ?? lower.split("@")[0], lastSeenAt: new Date() };
    if (existing) {
      db.update(schema.users).set(values).where(eq(schema.users.id, existing.id)).run();
      return { id: existing.id, role: "ADMIN" };
    }
    const created = db.insert(schema.users).values({ subjectHash: hash, provider, ...values }).returning().get();
    return { id: created.id, role: "ADMIN" };
  }

  const invite = lower
    ? db.select().from(schema.staffInvites)
        .where(and(eq(schema.staffInvites.email, lower), isNull(schema.staffInvites.acceptedAt), gt(schema.staffInvites.expiresAt, new Date())))
        .get()
    : undefined;

  if (invite) {
    const values = {
      role: invite.role,
      staffEmail: lower,
      displayName: invite.displayName || lower!.split("@")[0],
      helperType: invite.role === "HELPER" ? (invite.helperType ?? "COUNSELLOR") : null,
      lastSeenAt: new Date(),
    };
    db.update(schema.staffInvites).set({ acceptedAt: new Date() }).where(eq(schema.staffInvites.email, invite.email)).run();
    let id: string;
    if (existing) {
      db.update(schema.users).set(values).where(eq(schema.users.id, existing.id)).run();
      id = existing.id;
    } else {
      id = db.insert(schema.users).values({ subjectHash: hash, provider, ...values }).returning().get().id;
    }
    db.insert(schema.auditLog).values({ actorId: id, action: "staff.accept", target: id, area: "Helpers", label: `${values.displayName} accepted invite` }).run();
    return { id, role: invite.role };
  }

  if (existing) {
    db.update(schema.users).set({ lastSeenAt: new Date() }).where(eq(schema.users.id, existing.id)).run();
    return { id: existing.id, role: existing.role };
  }
  const created = db.insert(schema.users).values({ subjectHash: hash, provider }).returning().get();
  return { id: created.id, role: created.role };
}
