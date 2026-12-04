// src/lib/server/settings.ts — platform settings edited on the admin Settings page (content key "app.settings").
import "server-only";
import { getContent } from "./content";

export type Settings = Awaited<ReturnType<typeof getContent<"app.settings">>>;

export async function getSettings(): Promise<Settings> {
  return getContent("app.settings");
}
