// src/db/index.ts — one shared database connection (server only).
// Live (Vercel): a Turso database (hosted SQLite) set by TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.
// Laptop: the local file data/app.db (or DATABASE_FILE) when no Turso address is set.
import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

export function databaseUrl(): string {
  return process.env.TURSO_DATABASE_URL || `file:${process.env.DATABASE_FILE ?? "./data/app.db"}`;
}

function connect() {
  const client = createClient({ url: databaseUrl(), authToken: process.env.TURSO_DATABASE_TURSO_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN || undefined });
  return drizzle(client, { schema });
}

const globalForDb = globalThis as unknown as { __kdwDb?: ReturnType<typeof connect> };
export const db = globalForDb.__kdwDb ?? connect();
globalForDb.__kdwDb = db;
export { schema };
