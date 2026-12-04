// scripts/backup.mts — safe copy of the database and uploaded photos while the site is running.
//   npm run db:backup                 -> backups/<date-time>/app.db + uploads/
//   npm run db:backup -- /mnt/usb     -> same, inside the folder you give
// Uses SQLite's own backup, so the copy is complete even if people are using the site.
import { config } from "dotenv";
config({ path: ".env.local" });
config();
import Database from "better-sqlite3";
import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const file = process.env.DATABASE_FILE ?? path.join(process.cwd(), "data", "app.db");
const uploads = process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const target = path.join(process.argv[2] ?? path.join(process.cwd(), "backups"), stamp);
mkdirSync(target, { recursive: true });

const db = new Database(file, { readonly: true });
await db.backup(path.join(target, "app.db"));
db.close();
if (existsSync(uploads)) cpSync(uploads, path.join(target, "uploads"), { recursive: true });
console.log(`Backup written to ${target}`);
