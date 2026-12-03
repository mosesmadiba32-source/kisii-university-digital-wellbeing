// src/lib/server/google.ts — Google sign-in (OpenID Connect, authorization code + PKCE).
import "server-only";
import { Google } from "arctic";

export function googleEnabled(): boolean {
  return process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true" && !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;
}

export function google(): Google {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return new Google(process.env.GOOGLE_CLIENT_ID!, process.env.GOOGLE_CLIENT_SECRET!, `${base}/api/auth/google/callback`);
}

export const OAUTH_COOKIES = { state: "kdw_oauth_state", verifier: "kdw_oauth_verifier", next: "kdw_oauth_next" } as const;
