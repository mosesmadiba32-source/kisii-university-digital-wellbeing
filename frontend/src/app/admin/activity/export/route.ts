// GET /admin/activity/export — CSV of the activity log with the same filters as the page. Admins only.
import type { NextRequest } from "next/server";
import { audit, getCurrentUser } from "@/lib/server/session";
import { activityWhere, readActivity } from "@/lib/server/activity";

const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new Response("Not found", { status: 404 });
  const p = req.nextUrl.searchParams;
  const rows = await readActivity(activityWhere({ who: p.get("who") ?? "", area: p.get("area") ?? "", range: p.get("range") ?? "all" }), 20000);
  const csv = ["Time,Person,Action,Area,Item,Before,After", ...rows.map((r) =>
    [r.createdAt.toISOString(), r.actorName ?? (r.actorRole === "SEEKER" ? "Student" : "System"), r.action, r.area ?? "", r.label ?? "", r.before ?? "", r.after ?? ""].map(cell).join(","))].join("\n");
  await audit(user.id, "export", undefined, { area: "Settings", label: `Activity log exported (${rows.length} rows)` });
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="activity-log.csv"', "Cache-Control": "no-store" } });
}
