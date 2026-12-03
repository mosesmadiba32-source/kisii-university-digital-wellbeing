// src/db/index.ts — one shared database connection (server only).
import "server-only";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import * as schema from "./schema";

const file = process.env.DATABASE_FILE ?? path.join(process.cwd(), "data", "app.db");

const globalForDb = globalThis as unknown as { __kdwDb?: ReturnType<typeof drizzle<typeof schema>> };

function connect() {
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return drizzle(sqlite, { schema });
}

export const db = globalForDb.__kdwDb ?? connect();
if (process.env.NODE_ENV !== "production") globalForDb.__kdwDb = db;
export { schema };
