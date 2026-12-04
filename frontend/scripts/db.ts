// scripts/db.ts — create/upgrade the database and load the starting content.
//   npm run db:setup         -> run migrations, then add any missing content keys
//   npm run db:setup -- --reset-content   -> overwrite ALL content with the seed files (loses admin edits)
import { config } from "dotenv";
config({ path: ".env.local" });
config();
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { mkdirSync } from "node:fs";
import path from "node:path";
import * as schema from "../src/db/schema";
import seekerSeed from "../src/content/seeker-seed.json";
import staffSeed from "../src/content/staff-seed.json";
import siteSeed from "../src/content/site-seed.json";
import { eq } from "drizzle-orm";
import { mergeShape } from "../src/lib/content-shape";

const seed = { ...seekerSeed, ...staffSeed, ...siteSeed };

// Live: the Turso database (TURSO_DATABASE_URL + TURSO_AUTH_TOKEN). Laptop: the local file data/app.db.
const local = process.env.DATABASE_FILE ?? "./data/app.db";
const url = process.env.TURSO_DATABASE_URL || `file:${local}`;
if (url.startsWith("file:")) mkdirSync(path.dirname(local), { recursive: true });
const client = createClient({ url, authToken: process.env.TURSO_DATABASE_TURSO_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN || undefined });
const db = drizzle(client, { schema });
const where = url.startsWith("file:") ? local : url.replace(/\/\/.*@/, "//");

async function main() {
await client.execute("PRAGMA foreign_keys = ON");
await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
const reset = process.argv.includes("--reset-content");

// Texts that must change on existing installs because their meaning changed (privacy wording, fixed links).
// Each entry runs once; the version reached is stored under the key "app.contentVersion".
const FORCED: { version: number; key: keyof typeof seed; path: string[] }[] = [
  { version: 2, key: "seeker.book", path: ["privacyNote"] },
  { version: 2, key: "seeker.footer", path: ["updatesConsent"] },
  { version: 2, key: "seeker.requests", path: ["status"] },
];
const CONTENT_VERSION = 2;

let added = 0;
let upgraded = 0;
for (const [key, data] of Object.entries(seed)) {
  const row = (await db.select().from(schema.siteContent).where(eq(schema.siteContent.key, key)).get());
  if (!row || reset) {
    (await db.insert(schema.siteContent).values({ key, data }).onConflictDoUpdate({ target: schema.siteContent.key, set: { data, updatedAt: new Date() } }).run());
    added++;
  } else {
    // Keep every saved edit; add new fields from the seed; drop fields the pages no longer use.
    const merged = mergeShape(data as never, row.data);
    if (JSON.stringify(merged) !== JSON.stringify(row.data)) {
      (await db.update(schema.siteContent).set({ data: merged }).where(eq(schema.siteContent.key, key)).run());
      upgraded++;
    }
  }
}
const versionRow = (await db.select().from(schema.siteContent).where(eq(schema.siteContent.key, "app.contentVersion")).get());
const from = typeof versionRow?.data === "number" ? versionRow.data : 1;
for (const f of FORCED.filter((x) => x.version > from)) {
  const row = (await db.select().from(schema.siteContent).where(eq(schema.siteContent.key, f.key)).get());
  if (!row) continue;
  const data = structuredClone(row.data) as Record<string, unknown>;
  let target = data;
  let source = seed[f.key] as Record<string, unknown>;
  for (const p of f.path.slice(0, -1)) { target = target[p] as Record<string, unknown>; source = source[p] as Record<string, unknown>; }
  const last = f.path[f.path.length - 1];
  target[last] = source[last];
  (await db.update(schema.siteContent).set({ data }).where(eq(schema.siteContent.key, f.key)).run());
}
(await db.insert(schema.siteContent).values({ key: "app.contentVersion", data: CONTENT_VERSION })
  .onConflictDoUpdate({ target: schema.siteContent.key, set: { data: CONTENT_VERSION } }).run());
console.log(`Database ready at ${where}. Content keys: ${added} added, ${upgraded} upgraded, ${Object.keys(seed).length} in total.`);
client.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
