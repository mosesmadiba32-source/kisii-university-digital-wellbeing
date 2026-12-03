// src/lib/server/users.ts — find or create a user after a successful login.
import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { subjectHash } from "./crypto";

type Role = "SEEKER" | "HELPER" | "ADMIN";

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
}

/**
 * email is used ONLY to check staff invites and ADMIN_EMAILS. For students it is never stored.
 */
export function upsertUser(provider: string, subject: string, email: string | null): { id: string; role: Role } {
  const hash = subjectHash(provider, subject);
  const lower = email?.toLowerCase() ?? null;

  let role: Role = "SEEKER";
  let staffEmail: string | null = null;
  if (lower && adminEmails().includes(lower)) {
    role = "ADMIN";
    staffEmail = lower;
  } else if (lower) {
    const invite = db.select().from(schema.staffInvites).where(eq(schema.staffInvites.email, lower)).get();
    if (invite) {
      role = invite.role;
      staffEmail = lower;
    }
  }

  const existing = db.select().from(schema.users).where(eq(schema.users.subjectHash, hash)).get();
  if (existing) {
    const nextRole = staffEmail ? role : existing.role;
    db.update(schema.users)
      .set({ lastSeenAt: new Date(), role: nextRole, staffEmail: staffEmail ?? existing.staffEmail })
      .where(eq(schema.users.id, existing.id))
      .run();
    return { id: existing.id, role: nextRole };
  }
  const created = db.insert(schema.users).values({ subjectHash: hash, provider, role, staffEmail }).returning().get();
  return { id: created.id, role: created.role };
}
