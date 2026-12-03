// GET /api/auth/dev?role=SEEKER — LOCAL TESTING ONLY. Signs in a test user without Google.
// Works only when DEV_LOGIN=true AND the request comes to localhost / 127.0.0.1. Never enable on a live server.
import { NextResponse, type NextRequest } from "next/server";
import { audit, createSession, safeNext, sessionCookie } from "@/lib/server/session";
import { upsertUser } from "@/lib/server/users";

export async function GET(req: NextRequest) {
  const local = (h: string | null) => ["localhost", "127.0.0.1"].includes((h ?? "").split(",")[0].trim().split(":")[0]);
  const fwd = req.headers.get("x-forwarded-host");
  if (process.env.DEV_LOGIN !== "true" || !local(req.headers.get("host")) || (fwd !== null && !local(fwd))) {
    return new NextResponse("Not found", { status: 404 });
  }
  const role = req.nextUrl.searchParams.get("role") === "ADMIN" ? "ADMIN" : "SEEKER";
  const user = upsertUser("dev", `test-${role.toLowerCase()}`, null);
  const { token, expires } = await createSession(user.id);
  audit(user.id, "auth.signin", "dev");
  const res = NextResponse.redirect(new URL(safeNext(req.nextUrl.searchParams.get("next")), req.url));
  res.cookies.set(sessionCookie(token, expires));
  return res;
}
