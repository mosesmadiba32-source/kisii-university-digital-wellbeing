// src/lib/server/urgent.ts — loads the "Need help now" panel content (content key "urgent.support"),
// edited on the admin Urgent help page. Cached; refreshed the moment an admin saves.
import "server-only";
import { getPublicContent } from "./content";
import { settingsErrors, validContact, type UrgentSupportData } from "@/lib/urgent-support";

async function loadRaw(): Promise<UrgentSupportData> {
  return (await getPublicContent("urgent.support")) as UrgentSupportData;
}

export async function getUrgentSupport(): Promise<UrgentSupportData> {
  const raw = await loadRaw();
  const errors = settingsErrors(raw.settings);
  if (errors.length > 0) {
    // The admin page refuses to save invalid settings, so this only happens if the database was edited by hand.
    throw new Error(`urgent-support settings invalid: ${errors.join(", ")}`);
  }
  const contacts = raw.contacts.filter(validContact).sort((a, b) => a.sortOrder - b.sortOrder);
  return { settings: raw.settings, contacts };
}
