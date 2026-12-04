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
  await deleteExpiredSessions();
  // Related rows are deleted explicitly (the hosted database does not apply ON DELETE CASCADE by itself).
  const R = schema.supportRequests;
  const oldClosed = and(inArray(R.status, ["CLOSED", "CANCELLED"]), lt(R.updatedAt, new Date(now - retention.closedRequestsMonths * MONTH)));
  await db.delete(schema.requestMessages).where(inArray(schema.requestMessages.requestId, db.select({ id: R.id }).from(R).where(oldClosed))).run();
  const closed = (await db.delete(R).where(oldClosed).run()).rowsAffected;

  const inactive = and(eq(schema.users.role, "SEEKER"), lt(schema.users.lastSeenAt, new Date(now - retention.inactiveStudentMonths * MONTH)));
  const ids = db.select({ id: schema.users.id }).from(schema.users).where(inactive);
  await db.delete(schema.requestMessages).where(inArray(schema.requestMessages.requestId, db.select({ id: R.id }).from(R).where(inArray(R.userId, ids)))).run();
  await db.delete(R).where(inArray(R.userId, ids)).run();
  await db.delete(schema.checkIns).where(inArray(schema.checkIns.userId, ids)).run();
  await db.delete(schema.notifications).where(inArray(schema.notifications.userId, ids)).run();
  await db.delete(schema.sessions).where(inArray(schema.sessions.userId, ids)).run();
  const students = (await db.delete(schema.users).where(inactive).run()).rowsAffected;
  const logs = (await db.delete(schema.auditLog).where(lt(schema.auditLog.createdAt, new Date(now - retention.auditMonths * MONTH))).run()).rowsAffected;
  const notes = (await db.delete(schema.notifications).where(sql`${schema.notifications.createdAt} < ${now - 6 * MONTH}`).run()).rowsAffected;
  if (closed + students + logs + notes > 0) {
    await audit(null, "retention.run", undefined, { area: "Settings", label: "Old records removed", after: `${closed} requests, ${students} inactive student accounts, ${logs} log entries, ${notes} notifications` });
  }
}
