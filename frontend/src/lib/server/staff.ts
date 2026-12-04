// src/lib/server/staff.ts — data for the admin/helper frame (StaffShell) and small shared queries.
import "server-only";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getContent } from "./content";
import { getSettings } from "./settings";
import { getUrgentSupport } from "./urgent";
import { ago } from "@/lib/format";
import type { CurrentUser } from "./session";
import type { ShellProps } from "@/components/staff/StaffShell";

export async function shellProps(area: "admin" | "helper", user: CurrentUser): Promise<Omit<ShellProps, "children">> {
  const [admin, helper, settings, urgent] = await Promise.all([getContent("admin.shell"), getContent("helper.shell"), getSettings(), getUrgentSupport()]);
  const me = (await db.select({ name: schema.users.displayName, photo: schema.users.photoUrl }).from(schema.users).where(eq(schema.users.id, user.id)).get());
  const notes = (await db.select().from(schema.notifications).where(eq(schema.notifications.userId, user.id)).orderBy(desc(schema.notifications.createdAt)).limit(15).all());
  const isAdmin = area === "admin";
  return {
    areaTitle: isAdmin ? admin.areaTitle : helper.areaTitle,
    nav: isAdmin ? admin.nav : helper.nav,
    footerLinks: isAdmin ? admin.footerLinks : helper.footerLinks,
    words: admin,
    crest: settings.crest,
    tagline: settings.tagline,
    user: { name: me?.name ?? "Staff", photo: me?.photo ?? null },
    accountLinks: isAdmin ? [{ label: admin.nav[8].label, href: "/admin/settings" }] : [{ label: helper.nav[2].label, href: "/helper/profile" }],
    notes: notes.map((n) => ({ id: n.id, title: n.title, body: n.body, href: n.href, unread: !n.readAt, when: ago(n.createdAt) })),
    search: isAdmin,
    urgent,
  };
}

/** Display names of staff by id (for tables and the activity log). */
export async function staffNames(): Promise<Map<string, { name: string; role: string; helperType: string | null; photo: string | null }>> {
  const rows = (await db.select({ id: schema.users.id, name: schema.users.displayName, role: schema.users.role, helperType: schema.users.helperType, photo: schema.users.photoUrl })
    .from(schema.users).where(eq(schema.users.role, "HELPER")).all())
    .concat((await db.select({ id: schema.users.id, name: schema.users.displayName, role: schema.users.role, helperType: schema.users.helperType, photo: schema.users.photoUrl })
      .from(schema.users).where(eq(schema.users.role, "ADMIN")).all()));
  return new Map(rows.map((r) => [r.id, { name: r.name ?? "Staff", role: r.role, helperType: r.helperType, photo: r.photo }]));
}
