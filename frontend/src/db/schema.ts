// src/db/schema.ts — database tables for the seeker side.
// Students are stored ONLY as a one-way code made from their login provider's user ID: no name, no email.
import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const createdAt = () => integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`);

export const ROLES = ["SEEKER", "HELPER", "ADMIN"] as const;
export const MOODS = ["GREAT", "OKAY", "STRUGGLING", "OVERWHELMED"] as const;
export const REQUEST_KINDS = ["COUNSELLING", "GROUP", "URGENT_CALLBACK"] as const;
export const REQUEST_MODES = ["CHAT", "CALL", "IN_PERSON"] as const;
export const REQUEST_STATUSES = ["OPEN", "ASSIGNED", "SCHEDULED", "CLOSED", "CANCELLED"] as const;

export const users = sqliteTable("users", {
  id: id(),
  subjectHash: text("subject_hash").notNull(),
  provider: text("provider").notNull(),
  role: text("role", { enum: ROLES }).notNull().default("SEEKER"),
  staffEmail: text("staff_email"),
  createdAt: createdAt(),
  lastSeenAt: integer("last_seen_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
}, (t) => [uniqueIndex("users_subject_uq").on(t.subjectHash), uniqueIndex("users_staff_email_uq").on(t.staffEmail)]);

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(), // sha256 of the cookie token
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: createdAt(),
}, (t) => [index("sessions_user_idx").on(t.userId)]);

export const staffInvites = sqliteTable("staff_invites", {
  email: text("email").primaryKey(),
  role: text("role", { enum: ROLES }).notNull(),
  createdAt: createdAt(),
});

/** All page content. Edited from the admin side; pages never contain their own text. */
export const siteContent = sqliteTable("site_content", {
  key: text("key").primaryKey(),
  data: text("data", { mode: "json" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
});

export const checkIns = sqliteTable("check_ins", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  mood: text("mood", { enum: MOODS }).notNull(),
  createdAt: createdAt(),
}, (t) => [index("check_ins_user_idx").on(t.userId, t.createdAt)]);

export const supportRequests = sqliteTable("support_requests", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: REQUEST_KINDS }).notNull(),
  mode: text("mode", { enum: REQUEST_MODES }).notNull(),
  preferredTime: text("preferred_time").notNull(),
  messageCipher: text("message_cipher").notNull(), // AES-256-GCM, base64 iv.tag.data
  status: text("status", { enum: REQUEST_STATUSES }).notNull().default("OPEN"),
  createdAt: createdAt(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
}, (t) => [index("requests_user_idx").on(t.userId, t.createdAt), index("requests_status_idx").on(t.status)]);

export const notifications = sqliteTable("notifications", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  href: text("href"),
  readAt: integer("read_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
}, (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)]);

/** "Stay Updated" sign-ups: stored only with the consent tick, never linked to an account. */
export const subscribers = sqliteTable("subscribers", {
  email: text("email").primaryKey(),
  createdAt: createdAt(),
});

/** Append-only record of important actions. */
export const auditLog = sqliteTable("audit_log", {
  id: id(),
  actorId: text("actor_id"),
  action: text("action").notNull(),
  target: text("target"),
  createdAt: createdAt(),
}, (t) => [index("audit_created_idx").on(t.createdAt)]);
