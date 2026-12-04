// src/db/schema.ts — all database tables (student, helper and admin sides).
// Students are stored ONLY as a one-way code made from their login provider's user ID: no name, no email.
// Staff (helpers and admins) are invited by email; their email and display name are stored.
import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const createdAt = () => integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`);

export const ROLES = ["SEEKER", "HELPER", "ADMIN"] as const;
export const MOODS = ["GREAT", "OKAY", "STRUGGLING", "OVERWHELMED"] as const;
export const REQUEST_KINDS = ["COUNSELLING", "GROUP", "URGENT_CALLBACK"] as const;
export const REQUEST_MODES = ["CHAT", "CALL", "IN_PERSON"] as const;
export const REQUEST_STATUSES = ["OPEN", "ASSIGNED", "IN_PROGRESS", "CLOSED", "CANCELLED"] as const;
export const HELPER_TYPES = ["COUNSELLOR", "PEER"] as const;
export const AVAILABILITY = ["ON_DUTY", "ON_BREAK", "OFFLINE"] as const;
export const SENDERS = ["STUDENT", "HELPER"] as const;
export const SUB_STATUSES = ["SUBSCRIBED", "UNSUBSCRIBED"] as const;

export const users = sqliteTable("users", {
  id: id(),
  subjectHash: text("subject_hash").notNull(),
  provider: text("provider").notNull(),
  role: text("role", { enum: ROLES }).notNull().default("SEEKER"),
  staffEmail: text("staff_email"),
  displayName: text("display_name"), // staff only
  helperType: text("helper_type", { enum: HELPER_TYPES }), // helpers only
  photoUrl: text("photo_url"), // staff only
  availability: text("availability", { enum: AVAILABILITY }).notNull().default("OFFLINE"),
  blockedAt: integer("blocked_at", { mode: "timestamp_ms" }),
  blockedReason: text("blocked_reason"),
  createdAt: createdAt(),
  lastSeenAt: integer("last_seen_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
}, (t) => [uniqueIndex("users_subject_uq").on(t.subjectHash), uniqueIndex("users_staff_email_uq").on(t.staffEmail)]);

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(), // sha256 of the cookie token
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: createdAt(),
}, (t) => [index("sessions_user_idx").on(t.userId)]);

/** A staff member signs in with Google using the invited email before expiresAt to receive the role. */
export const staffInvites = sqliteTable("staff_invites", {
  email: text("email").primaryKey(),
  role: text("role", { enum: ROLES }).notNull(),
  helperType: text("helper_type", { enum: HELPER_TYPES }),
  displayName: text("display_name").notNull().default(""),
  invitedBy: text("invited_by"),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull().default(sql`0`), // set by the invite action
  acceptedAt: integer("accepted_at", { mode: "timestamp_ms" }),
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
  refNo: integer("ref_no").notNull().default(0), // shown as DW-<year>-<refNo>
  helperId: text("helper_id").references(() => users.id, { onDelete: "set null" }),
  assignedAt: integer("assigned_at", { mode: "timestamp_ms" }),
  firstReplyAt: integer("first_reply_at", { mode: "timestamp_ms" }),
  closedAt: integer("closed_at", { mode: "timestamp_ms" }),
  sessionAt: integer("session_at", { mode: "timestamp_ms" }),
  sessionNote: text("session_note"),
  createdAt: createdAt(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
}, (t) => [index("requests_user_idx").on(t.userId, t.createdAt), index("requests_status_idx").on(t.status),
  index("requests_helper_idx").on(t.helperId, t.status), uniqueIndex("requests_ref_uq").on(t.refNo)]);

/** Conversation on a request. Text is encrypted; only the student and the assigned helper can read it. */
export const requestMessages = sqliteTable("request_messages", {
  id: id(),
  requestId: text("request_id").notNull().references(() => supportRequests.id, { onDelete: "cascade" }),
  sender: text("sender", { enum: SENDERS }).notNull(),
  senderId: text("sender_id").references(() => users.id, { onDelete: "set null" }),
  bodyCipher: text("body_cipher").notNull(),
  createdAt: createdAt(),
}, (t) => [index("messages_request_idx").on(t.requestId, t.createdAt)]);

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
  status: text("status", { enum: SUB_STATUSES }).notNull().default("SUBSCRIBED"),
  source: text("source").notNull().default("Home page"),
  token: text("token").notNull().default(""), // for the unsubscribe link
  unsubscribedAt: integer("unsubscribed_at", { mode: "timestamp_ms" }),
  createdAt: createdAt(),
});

/** Append-only record of important actions. Never holds message text or student identity. */
export const auditLog = sqliteTable("audit_log", {
  id: id(),
  actorId: text("actor_id"),
  action: text("action").notNull(), // e.g. request.assign, content.edit
  target: text("target"), // id of the changed record
  area: text("area"), // Requests, Helpers, Content, Urgent help, Students, Subscribers, Settings, Sign-in
  label: text("label"), // what a person reads, e.g. "DW-2026-1047" or "Campus Security"
  before: text("before"),
  after: text("after"),
  createdAt: createdAt(),
}, (t) => [index("audit_created_idx").on(t.createdAt), index("audit_area_idx").on(t.area, t.createdAt)]);
