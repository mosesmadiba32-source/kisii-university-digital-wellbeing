// src/lib/server/urgent-admin.ts — the Need help now content as the admin Urgent help page sees it (not cached).
import "server-only";
import { getContent } from "./content";
import type { HelpContact, UrgentSupportData } from "@/lib/urgent-support";

const DAY = 24 * 60 * 60 * 1000;

export async function readUrgentForAdmin(): Promise<UrgentSupportData> {
  return (await getContent("urgent.support")) as UrgentSupportData;
}

/** A contact needs checking when nobody has pressed "Checked" in the last `days` days (or ever). */
export function needsCheck(c: HelpContact, days: number, now = Date.now()): boolean {
  if (!c.lastVerifiedAt) return true;
  return now - new Date(c.lastVerifiedAt).getTime() > days * DAY;
}

export async function contactsNeedingCheck(days: number): Promise<number> {
  const data = await readUrgentForAdmin();
  return data.contacts.filter((c) => c.isVisible && needsCheck(c, days)).length;
}
