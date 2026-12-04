// src/app/admin/layout.tsx — frame for every admin page. Only ADMIN users get past requireRole.
import { Suspense } from "react";
import StaffShell from "@/components/staff/StaffShell";
import { requireRole } from "@/lib/server/session";
import { shellProps } from "@/lib/server/staff";
import { runRetentionDaily } from "@/lib/server/retention";

export const instant = false; // depends on who is signed in

async function AdminFrame({ children }: { children: React.ReactNode }) {
  const user = await requireRole("ADMIN", "/admin");
  await runRetentionDaily();
  const props = await shellProps("admin", user);
  return <StaffShell {...props}>{children}</StaffShell>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="st-loading" aria-busy="true" />}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}
