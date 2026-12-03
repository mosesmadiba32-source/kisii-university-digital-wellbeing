import { LifeBuoy } from "lucide-react";
import { NEED_HELP } from "@/content/landing";
import UrgentLink from "@/components/urgent/UrgentLink";

export default function NeedHelpButton() {
  return (
    <UrgentLink className="lp-needhelp" hiddenWhenOpen>
      <LifeBuoy size={28} aria-hidden="true" />
      {NEED_HELP.label}
    </UrgentLink>
  );
}
