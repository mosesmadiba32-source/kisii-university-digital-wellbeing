import { LifeBuoy } from "lucide-react";
import { getPublicContent } from "@/lib/server/content";
import UrgentLink from "@/components/urgent/UrgentLink";

export default async function NeedHelpButton() {
  const { needHelp: NEED_HELP } = await getPublicContent("site.landing");
  return (
    <UrgentLink className="lp-needhelp" hiddenWhenOpen>
      <LifeBuoy size={28} aria-hidden="true" />
      {NEED_HELP.label}
    </UrgentLink>
  );
}
