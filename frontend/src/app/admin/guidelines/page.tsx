// /admin/guidelines — staff guidelines (edit them on Content → "Staff Guidelines").
import type { Metadata } from "next";
import { requireRole } from "@/lib/server/session";
import Guidelines from "@/components/staff/Guidelines";

export const instant = false;
export const metadata: Metadata = { title: "Guidelines | Admin | Kisii University Digital Wellbeing" };

export default async function AdminGuidelinesPage() {
  await requireRole("ADMIN", "/admin/guidelines");
  return <Guidelines />;
}
