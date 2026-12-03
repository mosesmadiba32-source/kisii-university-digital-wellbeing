// src/lib/server/content.ts — reads page content from the database (table site_content).
// The seed file is used only if a key is missing from the database, so pages never break.
import "server-only";
import { eq } from "drizzle-orm";
import { io } from "next/cache";
import { db, schema } from "@/db";
import seed from "@/content/seeker-seed.json";

export type SeedKey = keyof typeof seed;

export async function getContent<K extends SeedKey>(key: K): Promise<(typeof seed)[K]> {
  await io(); // synchronous database read: request-time only (Cache Components)
  const row = db.select().from(schema.siteContent).where(eq(schema.siteContent.key, key)).get();
  return (row?.data ?? seed[key]) as (typeof seed)[K];
}
