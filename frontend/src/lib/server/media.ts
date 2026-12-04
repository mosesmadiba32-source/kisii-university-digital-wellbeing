// src/lib/server/media.ts — photos uploaded from the admin and helper pages.
// Files are saved in data/uploads (next to the database, so backups include them) and served by /media/<name>.
import "server-only";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";

export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? path.join(process.cwd(), "data", "uploads");
export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

/** Checks the first bytes of the file, not just its name, so only real images are accepted. */
function imageType(b: Buffer): "png" | "jpg" | "webp" | null {
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return null;
}

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

export async function saveImage(file: unknown): Promise<UploadResult> {
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose an image file." };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "The image is larger than 3 MB." };
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return { ok: false, error: "Only PNG, JPG or WebP images are accepted." };
  mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${type}`;
  writeFileSync(path.join(UPLOAD_DIR, name), bytes);
  return { ok: true, url: `/media/${name}` };
}
