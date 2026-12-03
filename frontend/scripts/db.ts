// scripts/db.ts — create/upgrade the database and load the starting content.
//   npm run db:setup         -> run migrations, then add any missing content keys
//   npm run db:setup -- --reset-content   -> overwrite ALL content with the seed file
import { config } from "dotenv";
config({ path: ".env.local" });
config();
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { mkdirSync } from "node:fs";
import path from "node:path";
import * as schema from "../src/db/schema";
import seed from "../src/content/seeker-seed.json";

const file = process.env.DATABASE_FILE ?? path.join(process.cwd(), "data", "app.db");
mkdirSync(path.dirname(file), { recursive: true });
const sqlite = new Database(file);
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite, { schema });

migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
const reset = process.argv.includes("--reset-content");
let added = 0;
for (const [key, data] of Object.entries(seed)) {
  if (reset) {
    db.insert(schema.siteContent).values({ key, data }).onConflictDoUpdate({ target: schema.siteContent.key, set: { data, updatedAt: new Date() } }).run();
    added++;
  } else {
    const r = db.insert(schema.siteContent).values({ key, data }).onConflictDoNothing().run();
    added += r.changes;
  }
}
console.log(`Database ready at ${file}. Content keys written: ${added} of ${Object.keys(seed).length}.`);
sqlite.close();
