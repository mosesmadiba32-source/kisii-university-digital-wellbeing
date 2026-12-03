// src/app/(seeker)/layout.tsx — every signed-in student page: sign-in check, top navigation,
// Need help now panel, floating Get Help button.
// The project uses Cache Components, so everything that reads the session cookie or the database
// runs inside <Suspense> (rendered at request time).
import { Suspense } from "react";
import { Headphones } from "lucide-react";
import SeekerNav from "@/components/seeker/SeekerNav";
import UrgentSupportProvider from "@/components/urgent/UrgentSupportProvider";
import UrgentLink from "@/components/urgent/UrgentLink";
import { getUrgentSupport } from "@/lib/urgent-support";
import { getContent } from "@/lib/server/content";
import { requireUser } from "@/lib/server/session";
import { latestNotifications } from "./actions";
import "@/components/seeker/seeker.css";

// Student pages depend on who is signed in and are rendered at request time; navigations wait for them.
export const instant = false;

async function SeekerShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/home");
  const [nav, urgent, items] = await Promise.all([getContent("seeker.nav"), getUrgentSupport(), latestNotifications(user.id)]);
  const notes = items.map((n) => ({ id: n.id, title: n.title, body: n.body, href: n.href, unread: !n.readAt, at: n.createdAt.toISOString() }));

  return (
    <UrgentSupportProvider data={urgent}>
      <div className="sk">
        <SeekerNav nav={nav} notifications={notes} />
        {children}
        <UrgentLink className="sk-gethelp" hiddenWhenOpen>
          <Headphones aria-hidden="true" />
          {nav.getHelp}
        </UrgentLink>
      </div>
    </UrgentSupportProvider>
  );
}

export default function SeekerLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="sk sk-loading" aria-busy="true" />}>
      <SeekerShell>{children}</SeekerShell>
    </Suspense>
  );
}
