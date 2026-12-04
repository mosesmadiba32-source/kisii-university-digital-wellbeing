// src/lib/server/content.ts — every word, link and photo on every page comes from the database
// (table site_content), edited on the admin Content and Urgent help pages.
// The seed files are used only if a key is missing from the database, so pages never break.
import "server-only";
import { eq } from "drizzle-orm";
import { cacheTag, io } from "next/cache";
import { db, schema } from "@/db";
import seekerSeed from "@/content/seeker-seed.json";
import staffSeed from "@/content/staff-seed.json";
import siteSeed from "@/content/site-seed.json";

export const SEED = { ...seekerSeed, ...staffSeed, ...siteSeed };
export type SeedKey = keyof typeof SEED;
export type Content<K extends SeedKey> = (typeof SEED)[K];

/** Signed-in pages: read at request time. */
export async function getContent<K extends SeedKey>(key: K): Promise<Content<K>> {
  await io(); // synchronous database read: request-time only (Cache Components)
  return readKey(key);
}

/** Public pages (landing, sign-in, popups, Need help now): cached, refreshed the moment an admin saves. */
export async function getPublicContent<K extends SeedKey>(key: K): Promise<Content<K>> {
  "use cache";
  cacheTag(PUBLIC_TAG);
  return readKey(key);
}

export const PUBLIC_TAG = "public-content";

async function readKey<K extends SeedKey>(key: K): Promise<Content<K>> {
  try {
    const row = (await db.select().from(schema.siteContent).where(eq(schema.siteContent.key, key)).get());
    return (row?.data ?? SEED[key]) as Content<K>;
  } catch {
    return SEED[key]; // database not set up yet (for example during the very first build)
  }
}

export async function contentUpdatedAt(): Promise<Record<string, Date>> {
  const rows = (await db.select({ key: schema.siteContent.key, updatedAt: schema.siteContent.updatedAt }).from(schema.siteContent).all());
  return Object.fromEntries(rows.map((r) => [r.key, r.updatedAt]));
}
