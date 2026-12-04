// /helper/guidelines — staff guidelines (same text admins see).
import type { Metadata } from "next";
import { requireRole } from "@/lib/server/session";
import Guidelines from "@/components/staff/Guidelines";

export const instant = false;
export const metadata: Metadata = { title: "Guidelines | Helper | Kisii University Digital Wellbeing" };

export default async function HelperGuidelinesPage() {
  await requireRole("HELPER", "/helper/guidelines");
  return <Guidelines />;
}
