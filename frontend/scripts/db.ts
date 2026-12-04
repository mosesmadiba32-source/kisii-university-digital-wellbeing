// scripts/db.ts — create/upgrade the database and load the starting content.
//   npm run db:setup         -> run migrations, then add any missing content keys
//   npm run db:setup -- --reset-content   -> overwrite ALL content with the seed files (loses admin edits)
import { config } from "dotenv";
config({ path: ".env.local" });
config();
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { mkdirSync } from "node:fs";
import path from "node:path";
import * as schema from "../src/db/schema";
import seekerSeed from "../src/content/seeker-seed.json";
import staffSeed from "../src/content/staff-seed.json";
import siteSeed from "../src/content/site-seed.json";
import { eq } from "drizzle-orm";
import { mergeShape } from "../src/lib/content-shape";

const seed = { ...seekerSeed, ...staffSeed, ...siteSeed };

const file = process.env.DATABASE_FILE ?? path.join(process.cwd(), "data", "app.db");
mkdirSync(path.dirname(file), { recursive: true });
const sqlite = new Database(file);
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite, { schema });

migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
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
  const row = db.select().from(schema.siteContent).where(eq(schema.siteContent.key, key)).get();
  if (!row || reset) {
    db.insert(schema.siteContent).values({ key, data }).onConflictDoUpdate({ target: schema.siteContent.key, set: { data, updatedAt: new Date() } }).run();
    added++;
  } else {
    // Keep every saved edit; add new fields from the seed; drop fields the pages no longer use.
    const merged = mergeShape(data as never, row.data);
    if (JSON.stringify(merged) !== JSON.stringify(row.data)) {
      db.update(schema.siteContent).set({ data: merged }).where(eq(schema.siteContent.key, key)).run();
      upgraded++;
    }
  }
}
const versionRow = db.select().from(schema.siteContent).where(eq(schema.siteContent.key, "app.contentVersion")).get();
const from = typeof versionRow?.data === "number" ? versionRow.data : 1;
for (const f of FORCED.filter((x) => x.version > from)) {
  const row = db.select().from(schema.siteContent).where(eq(schema.siteContent.key, f.key)).get();
  if (!row) continue;
  const data = structuredClone(row.data) as Record<string, unknown>;
  let target = data;
  let source = seed[f.key] as Record<string, unknown>;
  for (const p of f.path.slice(0, -1)) { target = target[p] as Record<string, unknown>; source = source[p] as Record<string, unknown>; }
  const last = f.path[f.path.length - 1];
  target[last] = source[last];
  db.update(schema.siteContent).set({ data }).where(eq(schema.siteContent.key, f.key)).run();
}
db.insert(schema.siteContent).values({ key: "app.contentVersion", data: CONTENT_VERSION })
  .onConflictDoUpdate({ target: schema.siteContent.key, set: { data: CONTENT_VERSION } }).run();
console.log(`Database ready at ${file}. Content keys: ${added} added, ${upgraded} upgraded, ${Object.keys(seed).length} in total.`);
sqlite.close();
