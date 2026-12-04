// src/proxy.ts — fast first check for student, helper and admin pages: no session cookie means go to sign-in.
// (The full check against the database still happens in the page layout.)
import { NextResponse, type NextRequest } from "next/server";

export function proxy(req: NextRequest) {
  if (req.cookies.get("kdw_session")) return NextResponse.next();
  const next = req.nextUrl.pathname + req.nextUrl.search;
  return NextResponse.redirect(new URL(`/sign-in?next=${encodeURIComponent(next)}`, req.url));
}

export const config = {
  matcher: ["/home", "/explore/:path*", "/services/:path*", "/about-us/:path*", "/my-requests/:path*", "/admin/:path*", "/helper/:path*"],
};
