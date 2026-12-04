// GET /api/auth/dev?role=SEEKER|HELPER|ADMIN&n=1 — LOCAL TESTING ONLY. Signs in a test user without Google.
// Works only when DEV_LOGIN=true AND the request comes to localhost / 127.0.0.1. Never enable on a live server.
// n picks a different test person of the same role (1 to 5), e.g. two helpers.
import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { createSession, safeNext, sessionCookie, type Role } from "@/lib/server/session";
import { upsertUser } from "@/lib/server/users";

const TEST_NAMES: Record<string, string[]> = {
  HELPER: ["Test Counsellor", "Test Peer Counsellor", "Test Helper 3", "Test Helper 4", "Test Helper 5"],
  ADMIN: ["Test Admin", "Test Admin 2", "Test Admin 3", "Test Admin 4", "Test Admin 5"],
};

export async function GET(req: NextRequest) {
  const local = (h: string | null) => ["localhost", "127.0.0.1"].includes((h ?? "").split(",")[0].trim().split(":")[0]);
  const fwd = req.headers.get("x-forwarded-host");
  if (process.env.DEV_LOGIN !== "true" || !local(req.headers.get("host")) || (fwd !== null && !local(fwd))) {
    return new NextResponse("Not found", { status: 404 });
  }
  const asked = req.nextUrl.searchParams.get("role");
  const role: Role = asked === "ADMIN" || asked === "HELPER" ? asked : "SEEKER";
  const n = Math.min(5, Math.max(1, Number(req.nextUrl.searchParams.get("n")) || 1));
  const user = await upsertUser("dev", `test-${role.toLowerCase()}-${n}`, null);
  if (role !== "SEEKER") {
    (await db.update(schema.users)
      .set({ role, displayName: TEST_NAMES[role][n - 1], helperType: role === "HELPER" ? (n === 2 ? "PEER" : "COUNSELLOR") : null, staffEmail: `${role.toLowerCase()}${n}@test.local` })
      .where(eq(schema.users.id, user.id))
      .run());
  }
  const { token, expires } = await createSession(user.id);
  const res = NextResponse.redirect(new URL(safeNext(req.nextUrl.searchParams.get("next"), role), req.url));
  res.cookies.set(sessionCookie(token, expires));
  return res;
}
