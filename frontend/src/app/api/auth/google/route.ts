// GET /api/auth/google — sends the user to Google's own sign-in page. No password ever reaches this site.
import { NextResponse, type NextRequest } from "next/server";
import { generateCodeVerifier, generateState } from "arctic";
import { google, googleEnabled, OAUTH_COOKIES } from "@/lib/server/google";
import { getCurrentUser, safeNext } from "@/lib/server/session";

export async function GET(req: NextRequest) {
  const asked = req.nextUrl.searchParams.get("next") ?? "";
  const current = await getCurrentUser();
  if (current) return NextResponse.redirect(new URL(safeNext(asked, current.role), req.url));
  if (!googleEnabled()) return NextResponse.redirect(new URL("/sign-in?error=google_off", req.url));

  const state = generateState();
  const verifier = generateCodeVerifier();
  const url = google().createAuthorizationURL(state, verifier, ["openid", "email"]);
  url.searchParams.set("prompt", "select_account");

  const res = NextResponse.redirect(url);
  const opts = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: 600 };
  res.cookies.set(OAUTH_COOKIES.state, state, opts);
  res.cookies.set(OAUTH_COOKIES.verifier, verifier, opts);
  res.cookies.set(OAUTH_COOKIES.next, asked.startsWith("/") ? asked : "", opts); // empty = go to the home page of the user's role
  return res;
}
