// src/app/helper/layout.tsx — frame for every helper page. Only HELPER users get past requireRole.
import { Suspense } from "react";
import StaffShell from "@/components/staff/StaffShell";
import { requireRole } from "@/lib/server/session";
import { shellProps } from "@/lib/server/staff";

export const instant = false; // depends on who is signed in

async function HelperFrame({ children }: { children: React.ReactNode }) {
  const user = await requireRole("HELPER", "/helper");
  const props = await shellProps("helper", user);
  return <StaffShell {...props}>{children}</StaffShell>;
}

export default function HelperLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="st-loading" aria-busy="true" />}>
      <HelperFrame>{children}</HelperFrame>
    </Suspense>
  );
}
