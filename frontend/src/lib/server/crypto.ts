// src/lib/server/crypto.ts — AES-256-GCM for message text, HMAC for one-way subject codes.
import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

function key(name: "DATA_KEY" | "AUTH_SECRET"): Buffer {
  const v = process.env[name];
  if (!v || v.length < 32) throw new Error(`${name} must be set (at least 32 characters). See .env.example`);
  return createHash("sha256").update(v).digest();
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key("DATA_KEY"), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64")).join(".");
}

export function decrypt(token: string): string {
  const [iv, tag, data] = token.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", key("DATA_KEY"), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString("utf8");
}

/** One-way code for a login identity. The original ID cannot be recovered from it. */
export function subjectHash(provider: string, subject: string): string {
  return createHmac("sha256", key("AUTH_SECRET")).update(`${provider}:${subject}`).digest("hex");
}

export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");
export const randomToken = () => randomBytes(32).toString("base64url");
