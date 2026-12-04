// src/components/staff/NavLinks.tsx — sidebar links; highlights the page you are on.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";

export default function NavLinks({ items }: { items: { label: string; icon: string; href: string }[] }) {
  const path = usePathname();
  const root = items[0]?.href;
  return (
    <ul className="st-nav">
      {items.map((it) => {
        const active = it.href === root ? path === root : path === it.href || path.startsWith(`${it.href}/`);
        return (
          <li key={it.href}>
            <Link href={it.href} className={active ? "is-active" : undefined} aria-current={active ? "page" : undefined}>
              <Icon name={it.icon} />
              <span>{it.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
