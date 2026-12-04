// src/lib/format.ts — small text helpers shared by server and browser code. All dates are shown in Kenya time.
export const TZ = "Africa/Nairobi";

/** "Hello {name}" + { name: "Jane" } -> "Hello Jane" */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

const parts = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...o }).format(d);

/** 3 Dec, 10:24 */
export const dayTime = (d: Date) => `${parts(d, { day: "numeric", month: "short" })}, ${parts(d, { hour: "2-digit", minute: "2-digit", hour12: false })}`;
/** 3 Dec 2026 */
export const day = (d: Date) => parts(d, { day: "numeric", month: "short", year: "numeric" });
/** 3 Dec */
export const dayShort = (d: Date) => parts(d, { day: "numeric", month: "short" });
/** Thursday 3 Dec 2026 */
export const longDay = (d: Date) => parts(d, { weekday: "long", day: "numeric", month: "short", year: "numeric" });
/** Hour 0–23 in Kenya. */
export const hourInKenya = (d: Date) => Number(parts(d, { hour: "2-digit", hour12: false })) % 24;

/** 5 min ago / 2 h ago / 3 Dec */
export function ago(d: Date, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - d.getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
  return dayShort(d);
}

/** DW-2026-1047 */
export const refCode = (prefix: string, refNo: number, createdAt: Date) => `${prefix}-${parts(createdAt, { year: "numeric" })}-${refNo}`;

/** STU-7F3A9C: first 6 characters of the one-way code. The real identity cannot be worked out from it. */
export const studentCode = (subjectHash: string) => `STU-${subjectHash.slice(0, 6).toUpperCase()}`;

export const greetingKey = (d: Date) => {
  const h = hourInKenya(d);
  return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
};

/** Current time in milliseconds. Server pages run per request, so reading the clock there is intended. */
export const nowMs = () => Date.now();
