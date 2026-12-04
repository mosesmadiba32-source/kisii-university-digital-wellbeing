// GET /api/auth/google/callback — Google returns here. We check it, then start a session.
import { NextResponse, type NextRequest } from "next/server";
import { decodeIdToken, type OAuth2Tokens } from "arctic";
import { google, googleEnabled, OAUTH_COOKIES } from "@/lib/server/google";
import { audit, createSession, safeNext, sessionCookie } from "@/lib/server/session";
import { upsertUser } from "@/lib/server/users";

export async function GET(req: NextRequest) {
  const fail = (code: string) => {
    const res = NextResponse.redirect(new URL(`/sign-in?error=${code}`, req.url));
    Object.values(OAUTH_COOKIES).forEach((c) => res.cookies.delete(c));
    return res;
  };
  if (!googleEnabled()) return fail("google_off");

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const savedState = req.cookies.get(OAUTH_COOKIES.state)?.value;
  const verifier = req.cookies.get(OAUTH_COOKIES.verifier)?.value;
  if (!code || !state || !savedState || !verifier || state !== savedState) return fail("state");

  let tokens: OAuth2Tokens;
  try {
    tokens = await google().validateAuthorizationCode(code, verifier);
  } catch {
    return fail("google");
  }
  const claims = decodeIdToken(tokens.idToken()) as { sub?: string; email?: string; email_verified?: boolean };
  if (!claims.sub) return fail("google");
  const email = claims.email && claims.email_verified ? claims.email : null;

  const user = await upsertUser("google", claims.sub, email);
  const { token, expires } = await createSession(user.id);
  if (user.role !== "SEEKER") await audit(user.id, "auth.signin", user.id, { area: "Sign-in", label: "Signed in with Google" });

  const res = NextResponse.redirect(new URL(safeNext(req.cookies.get(OAUTH_COOKIES.next)?.value, user.role), req.url));
  res.cookies.set(sessionCookie(token, expires));
  Object.values(OAUTH_COOKIES).forEach((c) => res.cookies.delete(c));
  return res;
}
