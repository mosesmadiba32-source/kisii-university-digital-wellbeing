// src/app/helper/actions.ts — what a helper can do. Every action checks the HELPER role and that the request is assigned to them.
"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { AVAILABILITY } from "@/db/schema";
import { audit, requireRole } from "@/lib/server/session";
import { getContent } from "@/lib/server/content";
import { getSettings } from "@/lib/server/settings";
import { encrypt } from "@/lib/server/crypto";
import { saveImage, type UploadResult } from "@/lib/server/media";
import { adminIds, messagesLastHour, notify, notifyText, refOf } from "@/lib/server/requests";
import { dayTime } from "@/lib/format";

const helper = (path: string) => requireRole("HELPER", path);

function mine(requestId: string, helperId: string) {
  return db.select().from(schema.supportRequests).where(and(eq(schema.supportRequests.id, requestId), eq(schema.supportRequests.helperId, helperId))).get();
}
const done = (s: string) => s === "CLOSED" || s === "CANCELLED";

export async function setAvailability(form: FormData) {
  const me = await helper("/helper");
  const value = String(form.get("availability") ?? "");
  if (!(AVAILABILITY as readonly string[]).includes(value)) redirect("/helper");
  const shell = await getContent("admin.shell");
  db.update(schema.users).set({ availability: value as (typeof AVAILABILITY)[number] }).where(eq(schema.users.id, me.id)).run();
  audit(me.id, "staff.availability", me.id, { area: "Helpers", label: me.displayName ?? "", after: shell.availability[value as "ON_DUTY"] });
  revalidatePath("/helper", "layout");
  redirect(String(form.get("back") ?? "") === "profile" ? "/helper/profile" : "/helper");
}

export async function acceptRequest(requestId: string) {
  const me = await helper(`/helper/requests/${requestId}`);
  const r = mine(requestId, me.id);
  if (!r || r.status !== "ASSIGNED") redirect(`/helper/requests/${requestId}`);
  db.update(schema.supportRequests).set({ status: "IN_PROGRESS", updatedAt: new Date() }).where(eq(schema.supportRequests.id, r.id)).run();
  const ref = await refOf(r);
  notify([r.userId], await notifyText("studentAccepted"), await notifyText("studentAcceptedBody", { name: me.displayName ?? "", ref }), `/my-requests/${r.id}`);
  audit(me.id, "request.accept", r.id, { area: "Requests", label: ref, before: "ASSIGNED", after: "IN_PROGRESS" });
  revalidatePath(`/helper/requests/${requestId}`);
}

export async function sendHelperMessage(requestId: string, _prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const me = await helper(`/helper/requests/${requestId}`);
  const t = await getContent("helper.request");
  const r = mine(requestId, me.id);
  if (!r || done(r.status)) return { error: t.errors.state };
  const text = String(form.get("text") ?? "").trim();
  if (text.length < 1 || text.length > 2000) return { error: t.errors.text };
  const { security } = await getSettings();
  if (messagesLastHour(me.id) >= security.messagesPerHour) return { error: t.errors.rate };
  const now = new Date();
  db.insert(schema.requestMessages).values({ requestId, sender: "HELPER", senderId: me.id, bodyCipher: encrypt(text) }).run();
  db.update(schema.supportRequests)
    .set({ updatedAt: now, firstReplyAt: r.firstReplyAt ?? now, status: r.status === "ASSIGNED" ? "IN_PROGRESS" : r.status })
    .where(eq(schema.supportRequests.id, r.id)).run();
  const ref = await refOf(r);
  notify([r.userId], await notifyText("studentMessage", { name: me.displayName ?? "" }), await notifyText("studentMessageBody", { ref }), `/my-requests/${r.id}`);
  revalidatePath(`/helper/requests/${requestId}`);
  return {};
}

export async function setSession(requestId: string, form: FormData) {
  const me = await helper(`/helper/requests/${requestId}`);
  const t = await getContent("helper.request");
  const r = mine(requestId, me.id);
  if (!r || done(r.status)) redirect(`/helper/requests/${requestId}?err=${encodeURIComponent(t.errors.state)}`);
  const when = String(form.get("when") ?? "");
  const note = String(form.get("note") ?? "").trim();
  const at = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when) ? new Date(`${when}:00+03:00`) : null; // the form shows Kenya time
  if (!at || Number.isNaN(at.getTime()) || at.getTime() < Date.now() || note.length < 2 || note.length > 120) {
    redirect(`/helper/requests/${requestId}?err=${encodeURIComponent(t.errors.session)}`);
  }
  db.update(schema.supportRequests).set({ sessionAt: at, sessionNote: note, status: "IN_PROGRESS", updatedAt: new Date() }).where(eq(schema.supportRequests.id, r.id)).run();
  const ref = await refOf(r);
  notify([r.userId], await notifyText("studentSession", { ref }), await notifyText("studentSessionBody", { when: dayTime(at), note }), `/my-requests/${r.id}`);
  audit(me.id, "request.session", r.id, { area: "Requests", label: ref, after: dayTime(at) });
  redirect(`/helper/requests/${requestId}?ok=1`);
}

export async function closeRequest(requestId: string) {
  const me = await helper(`/helper/requests/${requestId}`);
  const r = mine(requestId, me.id);
  if (!r || done(r.status)) redirect(`/helper/requests/${requestId}`);
  db.update(schema.supportRequests).set({ status: "CLOSED", closedAt: new Date(), updatedAt: new Date() }).where(eq(schema.supportRequests.id, r.id)).run();
  const ref = await refOf(r);
  notify([r.userId], await notifyText("studentClosed", { ref }), await notifyText("studentClosedBody"), `/my-requests/${r.id}`);
  audit(me.id, "request.close", r.id, { area: "Requests", label: ref, before: r.status, after: "CLOSED" });
  redirect(`/helper/requests/${requestId}`);
}

/** The helper cannot take this request: it goes back to the admins to assign someone else. */
export async function returnToAdmin(requestId: string) {
  const me = await helper(`/helper/requests/${requestId}`);
  const r = mine(requestId, me.id);
  if (!r || done(r.status)) redirect("/helper/requests");
  db.update(schema.supportRequests).set({ status: "OPEN", helperId: null, assignedAt: null, firstReplyAt: null, updatedAt: new Date() }).where(eq(schema.supportRequests.id, r.id)).run();
  const ref = await refOf(r);
  notify(adminIds(), await notifyText("adminReturned", { ref }), await notifyText("adminReturnedBody"), `/admin/requests?ref=${r.refNo}&range=all`);
  audit(me.id, "request.return", r.id, { area: "Requests", label: ref, before: me.displayName ?? "", after: "—" });
  redirect("/helper/requests");
}

export async function saveProfile(form: FormData) {
  const me = await helper("/helper/profile");
  const t = await getContent("helper.profile");
  const name = String(form.get("name") ?? "").trim();
  const photo = String(form.get("photo") ?? "");
  if (name.length < 2 || name.length > 60) redirect(`/helper/profile?err=${encodeURIComponent(t.errors.name)}`);
  const photoUrl = /^\/media\/[a-z0-9]+-[a-f0-9]{12}\.(png|jpg|webp)$/.test(photo) ? photo : null;
  const before = db.select({ n: schema.users.displayName }).from(schema.users).where(eq(schema.users.id, me.id)).get()?.n ?? "";
  db.update(schema.users).set({ displayName: name, ...(photoUrl ? { photoUrl } : {}) }).where(eq(schema.users.id, me.id)).run();
  audit(me.id, "staff.profile", me.id, { area: "Helpers", label: name, before, after: name });
  revalidatePath("/helper", "layout");
  redirect("/helper/profile?ok=1");
}

export async function uploadOwnPhoto(form: FormData): Promise<UploadResult> {
  await helper("/helper/profile");
  return saveImage(form.get("file"));
}
