import Link from "next/link";
import { LifeBuoy } from "lucide-react";
import { NEED_HELP } from "@/content/landing";

export default function NeedHelpButton() {
  return (
    <Link href={NEED_HELP.href} className="lp-needhelp">
      <LifeBuoy size={28} aria-hidden="true" />
      {NEED_HELP.label}
    </Link>
  );
}
