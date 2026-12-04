// src/app/admin/actions.ts — everything an admin can change. Every action checks the ADMIN role itself,
// validates its input, writes one activity-log line, and never reads or returns student message text.
"use server";

import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { db, schema } from "@/db";
import { audit, requireRole } from "@/lib/server/session";
import { getContent, PUBLIC_TAG, SEED, type SeedKey } from "@/lib/server/content";
import { notify, notifyText, refOf } from "@/lib/server/requests";
import { isOwnImageUrl, saveImage, type UploadResult } from "@/lib/server/media";
import { mainAdminEmails } from "@/lib/server/users";
import { mailEnabled, sendMail } from "@/lib/server/mail";
import { sameShape } from "@/lib/content-shape";
import { fill } from "@/lib/format";
import { hiddenReason, settingsErrors, ICON_KEYS, ICON_STYLES, type HelpContact, type UrgentSupportData } from "@/lib/urgent-support";

const admin = (path: string) => requireRole("ADMIN", path);
const str = (form: FormData, k: string) => String(form.get(k) ?? "").trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PUBLIC_KEYS = new Set(["urgent.support", "site.landing", "site.modals", "app.settings"]);

async function saveKey(key: string, data: unknown) {
  (await db.insert(schema.siteContent).values({ key, data }).onConflictDoUpdate({ target: schema.siteContent.key, set: { data, updatedAt: new Date() } }).run());
  if (PUBLIC_KEYS.has(key)) updateTag(PUBLIC_TAG); // landing page, popups and Need help now refresh at once
}

/* ======================= Requests ======================= */

export async function assignRequest(form: FormData) {
  const me = await admin("/admin/requests");
  const t = await getContent("admin.requests");
  const id = str(form, "requestId");
  const helperId = str(form, "helperId");
  const back = str(form, "back") || "/admin/requests";
  const r = (await db.select().from(schema.supportRequests).where(eq(schema.supportRequests.id, id)).get());
  if (!r) redirect(`${back}${back.includes("?") ? "&" : "?"}err=${encodeURIComponent(t.errors.missing)}`);
  if (r.status === "CLOSED" || r.status === "CANCELLED") redirect(`/admin/requests?err=${encodeURIComponent(t.errors.closed)}`);
  const helper = (await db.select().from(schema.users).where(and(eq(schema.users.id, helperId), eq(schema.users.role, "HELPER"))).get());
  if (!helper) redirect(`/admin/requests?assign=${id}&err=${encodeURIComponent(t.errors.helper)}`);
  if (helper.id === r.helperId) redirect("/admin/requests?ok=assigned");

  const previous = r.helperId;
  (await db.update(schema.supportRequests)
    .set({ helperId: helper.id, status: "ASSIGNED", assignedAt: new Date(), firstReplyAt: null, updatedAt: new Date() })
    .where(eq(schema.supportRequests.id, id)).run());
  const ref = await refOf(r);
  const before = previous ? (await db.select({ n: schema.users.displayName }).from(schema.users).where(eq(schema.users.id, previous)).get())?.n ?? "—" : "—";
  await audit(me.id, previous ? "request.reassign" : "request.assign", id, { area: "Requests", label: `${ref} → ${helper.displayName}`, before, after: helper.displayName });
  await notify([helper.id], await notifyText("helperAssigned", { ref }), await notifyText("helperAssignedBody"), `/helper/requests/${id}`);
  if (previous) await notify([previous], await notifyText("helperUnassigned", { ref }), "", "/helper/requests");
  await notify([r.userId], await notifyText("studentAssigned"), await notifyText("studentAssignedBody", { name: helper.displayName ?? "", ref }), `/my-requests/${id}`);
  revalidatePath("/admin", "layout");
  redirect("/admin/requests?ok=assigned");
}

/* ======================= Staff (helpers and admins) ======================= */

export async function inviteStaff(form: FormData) {
  const me = await admin("/admin/helpers");
  const t = await getContent("admin.helpers");
  const back = str(form, "back") === "settings" ? "/admin/settings?tab=roles" : "/admin/helpers";
  const sep = back.includes("?") ? "&" : "?";
  const name = str(form, "name");
  const email = str(form, "email").toLowerCase();
  const kind = str(form, "kind"); // ADMIN | COUNSELLOR | PEER
  if (name.length < 2 || name.length > 60) redirect(`${back}${sep}invite=1&err=${encodeURIComponent(t.errors.name)}`);
  if (!EMAIL.test(email) || email.length > 200) redirect(`${back}${sep}invite=1&err=${encodeURIComponent(t.errors.email)}`);
  const taken = (await db.select({ id: schema.users.id }).from(schema.users).where(and(eq(schema.users.staffEmail, email), ne(schema.users.role, "SEEKER"))).get());
  if (taken || mainAdminEmails().includes(email)) redirect(`${back}${sep}invite=1&err=${encodeURIComponent(t.errors.exists)}`);
  const role = kind === "ADMIN" ? "ADMIN" : "HELPER";
  const helperType = kind === "PEER" ? "PEER" : kind === "COUNSELLOR" ? "COUNSELLOR" : null;
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  (await db.insert(schema.staffInvites).values({ email, role, helperType, displayName: name, invitedBy: me.id, expiresAt })
    .onConflictDoUpdate({ target: schema.staffInvites.email, set: { role, helperType, displayName: name, invitedBy: me.id, expiresAt, acceptedAt: null } }).run());
  await audit(me.id, "staff.invite", email, { area: "Helpers", label: `${name} (${kind === "ADMIN" ? "Admin" : kind === "PEER" ? "Peer Counsellor" : "Counsellor"})` });
  revalidatePath("/admin", "layout");
  redirect(`${back}${sep}ok=invited`);
}

export async function cancelInvite(form: FormData) {
  const me = await admin("/admin/helpers");
  const email = str(form, "email");
  const inv = (await db.select().from(schema.staffInvites).where(eq(schema.staffInvites.email, email)).get());
  if (inv) {
    (await db.delete(schema.staffInvites).where(eq(schema.staffInvites.email, email)).run());
    await audit(me.id, "staff.invite.cancel", email, { area: "Helpers", label: inv.displayName });
  }
  revalidatePath("/admin", "layout");
  redirect(str(form, "back") === "settings" ? "/admin/settings?tab=roles" : "/admin/helpers");
}

export async function changeStaffRole(form: FormData) {
  const me = await admin("/admin/helpers");
  const id = str(form, "userId");
  const kind = str(form, "kind");
  const back = str(form, "back") === "settings" ? "/admin/settings?tab=roles" : `/admin/helpers?view=${id}`;
  const u = (await db.select().from(schema.users).where(eq(schema.users.id, id)).get());
  if (!u || u.role === "SEEKER" || !["ADMIN", "COUNSELLOR", "PEER"].includes(kind)) redirect(back);
  if (u.staffEmail && mainAdminEmails().includes(u.staffEmail)) redirect(back); // main admins keep their role
  const shell = await getContent("admin.shell");
  const label = (role: string, type: string | null) => (role === "ADMIN" ? shell.roles.ADMIN : shell.helperTypes[(type ?? "COUNSELLOR") as "COUNSELLOR"]);
  if (kind === "ADMIN" && u.role === "HELPER") {
    const open = (await db.select({ n: sql<number>`count(*)` }).from(schema.supportRequests)
      .where(and(eq(schema.supportRequests.helperId, id), inArray(schema.supportRequests.status, ["ASSIGNED", "IN_PROGRESS"]))).get())?.n ?? 0;
    const t = await getContent("admin.helpers");
    if (open > 0) redirect(`${back}${back.includes("?") ? "&" : "?"}err=${encodeURIComponent(fill(t.removeBlocked, { n: open }))}`);
  }
  const role = kind === "ADMIN" ? "ADMIN" : "HELPER";
  const helperType = kind === "ADMIN" ? null : (kind as "COUNSELLOR" | "PEER");
  (await db.update(schema.users).set({ role, helperType, availability: role === "ADMIN" ? "OFFLINE" : u.availability }).where(eq(schema.users.id, id)).run());
  await audit(me.id, "staff.role", id, { area: "Helpers", label: u.displayName ?? "", before: label(u.role, u.helperType), after: label(role, helperType) });
  revalidatePath("/admin", "layout");
  redirect(`${back}${back.includes("?") ? "&" : "?"}ok=saved`);
}

export async function removeStaff(form: FormData) {
  const me = await admin("/admin/helpers");
  const id = str(form, "userId");
  const back = str(form, "back") === "settings" ? "/admin/settings?tab=roles" : "/admin/helpers";
  const sep = back.includes("?") ? "&" : "?";
  const u = (await db.select().from(schema.users).where(eq(schema.users.id, id)).get());
  if (!u || u.role === "SEEKER" || u.id === me.id || (u.staffEmail && mainAdminEmails().includes(u.staffEmail))) redirect(back);
  const open = (await db.select({ n: sql<number>`count(*)` }).from(schema.supportRequests)
    .where(and(eq(schema.supportRequests.helperId, id), inArray(schema.supportRequests.status, ["ASSIGNED", "IN_PROGRESS"]))).get())?.n ?? 0;
  const t = await getContent("admin.helpers");
  if (open > 0) redirect(`${back}${sep}view=${id}&err=${encodeURIComponent(fill(t.removeBlocked, { n: open }))}`);
  (await db.update(schema.users).set({ role: "SEEKER", helperType: null, availability: "OFFLINE", staffEmail: null, displayName: null, photoUrl: null }).where(eq(schema.users.id, id)).run());
  (await db.delete(schema.sessions).where(eq(schema.sessions.userId, id)).run()); // signed out everywhere at once
  if (u.staffEmail) (await db.delete(schema.staffInvites).where(eq(schema.staffInvites.email, u.staffEmail)).run());
  await audit(me.id, "staff.remove", id, { area: "Helpers", label: u.displayName ?? "" });
  revalidatePath("/admin", "layout");
  redirect(`${back}${sep}ok=removed`);
}

/* ======================= Students ======================= */

export async function blockStudent(form: FormData) {
  const me = await admin("/admin/students");
  const t = await getContent("admin.students");
  const id = str(form, "userId");
  const reason = str(form, "reason");
  const code = str(form, "code");
  if (reason.length < 3 || reason.length > 120) redirect(`/admin/students?code=${code}&err=${encodeURIComponent(t.errors.reason)}`);
  const u = (await db.select().from(schema.users).where(and(eq(schema.users.id, id), eq(schema.users.role, "SEEKER"))).get());
  if (!u) redirect("/admin/students");
  (await db.update(schema.users).set({ blockedAt: new Date(), blockedReason: reason }).where(eq(schema.users.id, id)).run());
  await audit(me.id, "student.block", id, { area: "Students", label: `${code} (${reason})` });
  revalidatePath("/admin/students");
  redirect(`/admin/students?code=${code}&ok=blocked`);
}

export async function unblockStudent(form: FormData) {
  const me = await admin("/admin/students");
  const id = str(form, "userId");
  const code = str(form, "code");
  (await db.update(schema.users).set({ blockedAt: null, blockedReason: null }).where(and(eq(schema.users.id, id), eq(schema.users.role, "SEEKER"))).run());
  await audit(me.id, "student.unblock", id, { area: "Students", label: code });
  revalidatePath("/admin/students");
  redirect(`/admin/students?code=${code}&ok=unblocked`);
}

/** A notice in every student's bell. Goes to everyone at once, never to one student. */
export async function sendNoticeToAll(form: FormData) {
  const me = await admin("/admin/students");
  const t = await getContent("admin.students");
  const title = str(form, "title");
  const body = str(form, "body");
  if (title.length < 2 || title.length > 80 || body.length < 2 || body.length > 500) redirect(`/admin/students?notice=1&err=${encodeURIComponent(t.errors.notice)}`);
  const ids = (await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.role, "SEEKER")).all()).map((u) => u.id);
  for (let i = 0; i < ids.length; i += 500) await notify(ids.slice(i, i + 500), title, body, "/home");
  await audit(me.id, "student.notice", undefined, { area: "Students", label: title, after: `${ids.length} students` });
  redirect(`/admin/students?ok=notice&n=${ids.length}`);
}

/* ======================= Subscribers ======================= */

export async function removeSubscriber(form: FormData) {
  const me = await admin("/admin/subscribers");
  const email = str(form, "email");
  if ((await db.delete(schema.subscribers).where(eq(schema.subscribers.email, email)).run()).rowsAffected > 0) {
    await audit(me.id, "subscriber.remove", undefined, { area: "Subscribers", label: email.replace(/^(.).*(@.*)$/, "$1***$2") });
  }
  revalidatePath("/admin/subscribers");
  redirect("/admin/subscribers?ok=removed");
}

export async function sendSubscriberUpdate(form: FormData) {
  const me = await admin("/admin/subscribers");
  const t = await getContent("admin.subscribers");
  const subject = str(form, "subject");
  const message = str(form, "message");
  if (!mailEnabled()) redirect(`/admin/subscribers?err=${encodeURIComponent(t.mailOff)}`);
  if (subject.length < 2 || subject.length > 120 || message.length < 2 || message.length > 5000) redirect(`/admin/subscribers?err=${encodeURIComponent(t.errors.fields)}`);
  const list = (await db.select().from(schema.subscribers).where(eq(schema.subscribers.status, "SUBSCRIBED")).all());
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  let sent = 0;
  for (const s of list) {
    try {
      await sendMail(s.email, subject, `${message}\n\n—\nTo stop these emails: ${base}/unsubscribe?t=${s.token}`);
      sent++;
    } catch {
      /* one failed address does not stop the others */
    }
  }
  if (sent === 0 && list.length > 0) redirect(`/admin/subscribers?err=${encodeURIComponent(t.errors.send)}`);
  await audit(me.id, "subscriber.send", undefined, { area: "Subscribers", label: subject, after: `${sent} of ${list.length} sent` });
  redirect(`/admin/subscribers?ok=sent&n=${sent}`);
}

/* ======================= Content (generic editor) ======================= */

export type SaveState = { ok?: boolean; error?: string; savedAt?: number };

/** Short "what changed" text for the activity log: changed field names with old and new text (max 3). */
function diffSummary(before: unknown, after: unknown, path = ""): { b: string[]; a: string[] } {
  const out = { b: [] as string[], a: [] as string[] };
  const walk = (x: unknown, y: unknown, p: string) => {
    if (out.a.length >= 3 || JSON.stringify(x) === JSON.stringify(y)) return;
    if (x && y && typeof x === "object" && typeof y === "object" && !Array.isArray(x) && !Array.isArray(y)) {
      for (const k of Object.keys(y as object)) walk((x as Record<string, unknown>)[k], (y as Record<string, unknown>)[k], p ? `${p}.${k}` : k);
      return;
    }
    if (Array.isArray(x) && Array.isArray(y) && x.length === y.length) {
      y.forEach((v, i) => walk(x[i], v, `${p}[${i + 1}]`));
      return;
    }
    const show = (v: unknown) => (typeof v === "string" ? v : Array.isArray(v) ? `${v.length} items` : JSON.stringify(v)).slice(0, 120);
    out.b.push(`${p}: ${show(x)}`);
    out.a.push(`${p}: ${show(y)}`);
  };
  walk(before, after, path);
  return out;
}

export async function saveContent(key: string, json: string): Promise<SaveState> {
  const me = await admin("/admin/content");
  const t = await getContent("admin.content");
  if (!(key in SEED) || key === "urgent.support" || key === "app.settings") return { error: t.errors.unknown };
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return { error: t.errors.shape };
  }
  if (!sameShape(SEED[key as SeedKey] as never, value)) return { error: t.errors.shape };
  const before = await getContent(key as SeedKey);
  await saveKey(key, value);
  const d = diffSummary(before, value);
  const sections = t.sections as Record<string, { name: string }>;
  await audit(me.id, "content.edit", key, { area: "Content", label: sections[key]?.name ?? key, before: d.b.join(" | ") || null, after: d.a.join(" | ") || null });
  revalidatePath("/", "layout");
  return { ok: true, savedAt: Date.now() };
}

export async function uploadImage(form: FormData): Promise<UploadResult> {
  const me = await requireRole("ADMIN", "/admin");
  const r = await saveImage(form.get("file"));
  if (r.ok) await audit(me.id, "media.upload", undefined, { area: "Content", label: r.url });
  return r;
}

/* ======================= Urgent help ======================= */

async function urgentData(): Promise<UrgentSupportData> {
  return structuredClone((await getContent("urgent.support")) as UrgentSupportData);
}

async function saveUrgent(data: UrgentSupportData) {
  data.contacts.sort((a, b) => a.sortOrder - b.sortOrder).forEach((c, i) => (c.sortOrder = i + 1));
  await saveKey("urgent.support", data);
  revalidatePath("/admin/urgent-help");
  revalidatePath("/", "layout");
}

const shownCount = (contacts: HelpContact[]) => contacts.filter((c) => hiddenReason(c) === null).length;

export async function saveContact(form: FormData) {
  const me = await admin("/admin/urgent-help");
  const t = await getContent("admin.urgent");
  const data = await urgentData();
  const id = str(form, "id");
  const existing = data.contacts.find((c) => c.id === id);
  const actionType = str(form, "actionType") === "LINK" ? "LINK" : "CALL";
  const phone = str(form, "phone");
  const c: HelpContact = {
    id: existing?.id ?? `c-${Date.now().toString(36)}`,
    title: String(form.get("title") ?? "").replace(/\r/g, "").trim(),
    description: String(form.get("description") ?? "").replace(/\r/g, "").trim(),
    actionType,
    phone: actionType === "CALL" ? phone : "",
    buttonLabel: str(form, "buttonLabel"),
    href: actionType === "LINK" ? str(form, "href") : "",
    iconKey: (ICON_KEYS as string[]).includes(str(form, "iconKey")) ? (str(form, "iconKey") as HelpContact["iconKey"]) : "phone",
    iconStyle: (ICON_STYLES as string[]).includes(str(form, "iconStyle")) ? (str(form, "iconStyle") as HelpContact["iconStyle"]) : "blue",
    sortOrder: existing?.sortOrder ?? data.contacts.length + 1,
    isVisible: form.get("isVisible") === "on",
    // Changing the number means it has not been checked yet.
    lastVerifiedAt: existing && existing.phone === phone && existing.href === str(form, "href") ? existing.lastVerifiedAt : null,
    hours: str(form, "hours").slice(0, 30),
  };
  const back = `/admin/urgent-help?${existing ? `edit=${c.id}` : "add=1"}`;
  if (c.isVisible && hiddenReason(c) !== null) redirect(`${back}&err=${encodeURIComponent(t.errors.invalid)}`);
  if (c.title.length < 2 || c.title.length > 48 || c.buttonLabel.length < 1 || c.buttonLabel.length > 24 || c.description.length > 60) redirect(`${back}&err=${encodeURIComponent(t.errors.invalid)}`);
  const next = existing ? data.contacts.map((x) => (x.id === c.id ? c : x)) : [...data.contacts, c];
  if (shownCount(next) === 0) redirect(`${back}&err=${encodeURIComponent(t.keepOne)}`);
  data.contacts = next;
  await saveUrgent(data);
  const one = (x?: HelpContact) => (x ? `${x.title.replace(/\n/g, " ")}: ${x.actionType === "CALL" ? x.phone : x.href}${x.isVisible ? "" : " (hidden)"}` : null);
  await audit(me.id, existing ? "urgent.edit" : "urgent.add", c.id, { area: "Urgent help", label: c.title.replace(/\n/g, " "), before: one(existing), after: one(c) });
  redirect("/admin/urgent-help?ok=saved");
}

export async function deleteContact(form: FormData) {
  const me = await admin("/admin/urgent-help");
  const t = await getContent("admin.urgent");
  const data = await urgentData();
  const c = data.contacts.find((x) => x.id === str(form, "id"));
  if (!c) redirect("/admin/urgent-help");
  const next = data.contacts.filter((x) => x.id !== c.id);
  if (shownCount(next) === 0) redirect(`/admin/urgent-help?err=${encodeURIComponent(t.keepOne)}`);
  data.contacts = next;
  await saveUrgent(data);
  await audit(me.id, "urgent.delete", c.id, { area: "Urgent help", label: c.title.replace(/\n/g, " "), before: c.actionType === "CALL" ? c.phone : c.href });
  redirect("/admin/urgent-help?ok=deleted");
}

export async function markContactChecked(form: FormData) {
  const me = await admin("/admin/urgent-help");
  const data = await urgentData();
  const c = data.contacts.find((x) => x.id === str(form, "id"));
  if (!c) redirect("/admin/urgent-help");
  c.lastVerifiedAt = new Date().toISOString();
  await saveUrgent(data);
  await audit(me.id, "urgent.check", c.id, { area: "Urgent help", label: c.title.replace(/\n/g, " ") });
  redirect("/admin/urgent-help?ok=checked");
}

export async function toggleContact(form: FormData) {
  const me = await admin("/admin/urgent-help");
  const t = await getContent("admin.urgent");
  const data = await urgentData();
  const c = data.contacts.find((x) => x.id === str(form, "id"));
  if (!c) redirect("/admin/urgent-help");
  c.isVisible = !c.isVisible;
  if (c.isVisible && hiddenReason(c) !== null) redirect(`/admin/urgent-help?edit=${c.id}&err=${encodeURIComponent(t.errors.invalid)}`);
  if (shownCount(data.contacts) === 0) redirect(`/admin/urgent-help?err=${encodeURIComponent(t.keepOne)}`);
  await saveUrgent(data);
  await audit(me.id, "urgent.toggle", c.id, { area: "Urgent help", label: c.title.replace(/\n/g, " "), before: c.isVisible ? "Hidden" : "Shown", after: c.isVisible ? "Shown" : "Hidden" });
  redirect("/admin/urgent-help?ok=saved");
}

export async function moveContact(form: FormData) {
  const me = await admin("/admin/urgent-help");
  const data = await urgentData();
  const list = [...data.contacts].sort((a, b) => a.sortOrder - b.sortOrder);
  const i = list.findIndex((x) => x.id === str(form, "id"));
  const j = str(form, "dir") === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) redirect("/admin/urgent-help");
  [list[i], list[j]] = [list[j], list[i]];
  list.forEach((c, k) => (c.sortOrder = k + 1));
  data.contacts = list;
  await saveUrgent(data);
  await audit(me.id, "urgent.order", list[j].id, { area: "Urgent help", label: list[j].title.replace(/\n/g, " ") });
  redirect("/admin/urgent-help");
}

export async function saveUrgentPanelText(json: string): Promise<SaveState> {
  const me = await admin("/admin/urgent-help");
  const t = await getContent("admin.urgent");
  let settings: UrgentSupportData["settings"];
  try {
    settings = JSON.parse(json);
  } catch {
    return { error: t.errors.settings };
  }
  if (!sameShape(SEED["urgent.support"].settings as never, settings) || settingsErrors(settings).length > 0) return { error: t.errors.settings };
  const data = await urgentData();
  const d = diffSummary(data.settings, settings);
  data.settings = settings;
  await saveUrgent(data);
  await audit(me.id, "urgent.edit", "settings", { area: "Urgent help", label: "Panel text", before: d.b.join(" | ") || null, after: d.a.join(" | ") || null });
  return { ok: true, savedAt: Date.now() };
}

/* ======================= Settings ======================= */

export async function saveSettings(form: FormData) {
  const me = await admin("/admin/settings");
  const t = await getContent("admin.settings");
  const current = structuredClone(await getContent("app.settings"));
  const tab = str(form, "tab");
  const next = structuredClone(current);
  const num = (k: string, allowed: number[], fallback: number) => (allowed.includes(Number(form.get(k))) ? Number(form.get(k)) : fallback);
  if (tab === "general") {
    next.platformName = str(form, "platformName");
    next.tagline = str(form, "tagline");
    next.supportEmail = str(form, "supportEmail");
    const crest = str(form, "crest");
    if (isOwnImageUrl(crest) || crest.startsWith("/brand/")) next.crest = crest;
    if (next.platformName.length < 3 || next.platformName.length > 80 || next.tagline.length < 2 || next.tagline.length > 40 || !EMAIL.test(next.supportEmail)) {
      redirect(`/admin/settings?tab=general&err=${encodeURIComponent(t.errors.fields)}`);
    }
  } else if (tab === "privacy") {
    next.retention.closedRequestsMonths = num("closedRequestsMonths", [6, 12, 24, 36], current.retention.closedRequestsMonths);
    next.retention.auditMonths = num("auditMonths", [6, 12, 24, 36], current.retention.auditMonths);
    next.retention.inactiveStudentMonths = num("inactiveStudentMonths", [12, 24, 36, 48], current.retention.inactiveStudentMonths);
  } else if (tab === "security") {
    next.security.sessionDays = num("sessionDays", [1, 3, 7, 14], current.security.sessionDays);
    next.security.requestsPerHour = num("requestsPerHour", [3, 5, 10], current.security.requestsPerHour);
    next.security.messagesPerHour = num("messagesPerHour", [20, 30, 60], current.security.messagesPerHour);
    next.contactCheckDays = num("contactCheckDays", [14, 30, 60, 90], current.contactCheckDays);
  } else redirect("/admin/settings");
  const d = diffSummary(current, next);
  if (d.a.length === 0) redirect(`/admin/settings?tab=${tab}`);
  await saveKey("app.settings", next);
  await audit(me.id, "settings.edit", tab, { area: "Settings", label: t.tabs[tab as keyof typeof t.tabs], before: d.b.join(" | "), after: d.a.join(" | ") });
  revalidatePath("/", "layout");
  redirect(`/admin/settings?tab=${tab}&ok=saved`);
}
