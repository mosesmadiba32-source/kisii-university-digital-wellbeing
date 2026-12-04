// src/lib/content-shape.ts — keeps saved content in the same shape as the seed files,
// so an edit can never remove a text a page needs. Used by the admin editor and by "npm run db:setup".

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

const isObj = (v: unknown): v is Record<string, Json> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Template for one new list item: same keys as the first seed item, empty texts. */
export function blankLike(sample: Json): Json {
  if (typeof sample === "string") return "";
  if (typeof sample === "number") return 0;
  if (typeof sample === "boolean") return false;
  if (sample === null) return null;
  if (Array.isArray(sample)) return [];
  return Object.fromEntries(Object.entries(sample).map(([k, v]) => [k, blankLike(v)]));
}

/**
 * Seed shape + saved values. Keys the seed does not have are dropped; keys the saved value lacks are added from the seed.
 * Lists keep the saved items (each item completed from the first seed item).
 */
export function mergeShape(seed: Json, saved: unknown): Json {
  if (isObj(seed)) {
    const s = isObj(saved) ? saved : {};
    return Object.fromEntries(Object.entries(seed).map(([k, v]) => [k, k in s ? mergeShape(v, s[k]) : v]));
  }
  if (Array.isArray(seed)) {
    if (!Array.isArray(saved)) return seed;
    const sample = seed[0];
    return sample === undefined ? (saved as Json[]) : saved.map((item) => mergeShape(sample, item));
  }
  if (seed === null) return (saved === null || typeof saved === "string") ? (saved as Json) : null;
  return typeof saved === typeof seed ? (saved as Json) : seed;
}

/** True when value has exactly the seed's shape and every text is at most maxText characters. */
export function sameShape(seed: Json, value: unknown, maxText = 5000): boolean {
  if (isObj(seed)) {
    if (!isObj(value)) return false;
    const a = Object.keys(seed).sort().join("|");
    const b = Object.keys(value).sort().join("|");
    return a === b && Object.keys(seed).every((k) => sameShape(seed[k], value[k], maxText));
  }
  if (Array.isArray(seed)) {
    if (!Array.isArray(value) || value.length > 200) return false;
    return seed[0] === undefined || value.every((v) => sameShape(seed[0], v, maxText));
  }
  if (seed === null) return value === null || (typeof value === "string" && value.length <= maxText);
  if (typeof seed === "string") return typeof value === "string" && value.length <= maxText;
  return typeof value === typeof seed;
}
