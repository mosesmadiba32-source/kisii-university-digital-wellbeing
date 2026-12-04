// src/lib/server/retention.ts — removes old records using the periods set on the admin Settings page.
// Runs at most once a day, the first time an admin opens any admin page that day.
import "server-only";
import { and, eq, inArray, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "./settings";
import { audit, deleteExpiredSessions } from "./session";

const MONTH = 30 * 24 * 60 * 60 * 1000;
let lastRun = 0;

export async function runRetentionDaily() {
  if (Date.now() - lastRun < 24 * 60 * 60 * 1000) return;
  lastRun = Date.now();
  const { retention } = await getSettings();
  const now = Date.now();
  deleteExpiredSessions();
  const closed = db.delete(schema.supportRequests)
    .where(and(inArray(schema.supportRequests.status, ["CLOSED", "CANCELLED"]), lt(schema.supportRequests.updatedAt, new Date(now - retention.closedRequestsMonths * MONTH)))).run().changes;
  const students = db.delete(schema.users)
    .where(and(eq(schema.users.role, "SEEKER"), lt(schema.users.lastSeenAt, new Date(now - retention.inactiveStudentMonths * MONTH)))).run().changes;
  const logs = db.delete(schema.auditLog).where(lt(schema.auditLog.createdAt, new Date(now - retention.auditMonths * MONTH))).run().changes;
  const notes = db.delete(schema.notifications).where(sql`${schema.notifications.createdAt} < ${now - 6 * MONTH}`).run().changes;
  if (closed + students + logs + notes > 0) {
    audit(null, "retention.run", undefined, { area: "Settings", label: "Old records removed", after: `${closed} requests, ${students} inactive student accounts, ${logs} log entries, ${notes} notifications` });
  }
}
