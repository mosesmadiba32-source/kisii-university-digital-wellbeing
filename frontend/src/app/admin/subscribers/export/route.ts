// GET /admin/subscribers/export — CSV of subscribers (email, joined, source, status). Admins only.
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { audit, getCurrentUser } from "@/lib/server/session";

const cell = (v: string) => (/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""'); // stops spreadsheet formulas

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return new Response("Not found", { status: 404 });
  const rows = (await db.select().from(schema.subscribers).orderBy(desc(schema.subscribers.createdAt)).all());
  const csv = ["Email,Joined,Source,Status", ...rows.map((r) => [r.email, r.createdAt.toISOString().slice(0, 10), r.source, r.status].map((v) => `"${cell(v)}"`).join(","))].join("\n");
  await audit(user.id, "subscriber.export", undefined, { area: "Subscribers", label: `${rows.length} rows` });
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="subscribers.csv"', "Cache-Control": "no-store" } });
}
