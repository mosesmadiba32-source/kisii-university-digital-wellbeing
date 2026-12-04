import { defineConfig } from "drizzle-kit";

// Live: Turso (hosted SQLite). Laptop: the local file data/app.db.
const turso = process.env.TURSO_DATABASE_URL;

export default defineConfig(
  turso
    ? { dialect: "turso", schema: "./src/db/schema.ts", out: "./drizzle", dbCredentials: { url: turso, authToken: process.env.TURSO_AUTH_TOKEN } }
    : { dialect: "sqlite", schema: "./src/db/schema.ts", out: "./drizzle", dbCredentials: { url: process.env.DATABASE_FILE ?? "./data/app.db" } },
);
