// src/components/seeker/SeekerNav.tsx — top navigation for signed-in students:
// crest + KISII UNIVERSITY, Home, Explore/Services/About dropdowns, notifications bell, account menu.
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Bell, ChevronDown, UserRound } from "lucide-react";
import Icon from "./Icon";
import { markNotificationsRead } from "@/app/(seeker)/actions";

type Child = { label: string; href: string };
type Item = { label: string; icon: string; href?: string; children?: Child[] };
type Nav = { items: Item[]; notificationsLabel: string; noNotifications: string; accountLabel: string; myRequests: string; signOut: string };
type Note = { id: string; title: string; body: string; href: string | null; unread: boolean; at: string };

export default function SeekerNav({ nav, notifications }: { nav: Nav; notifications: Note[] }) {
  const path = usePathname();
  const [openState, setOpenState] = useState<{ k: string; path: string } | null>(null);
  const open = openState?.path === path ? openState.k : null;
  const setOpen = (k: string | null) => setOpenState(k ? { k, path } : null);
  const [, start] = useTransition();
  const root = useRef<HTMLElement>(null);
  const unread = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpenState(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenState(null);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const isActive = (it: Item) =>
    it.href ? path === it.href : (it.children ?? []).some((c) => path === c.href || path.startsWith(c.href + "/")) || path.startsWith("/" + it.label.toLowerCase());

  const toggle = (k: string) => setOpen(open === k ? null : k);

  return (
    <header className="sk-nav" ref={root}>
      <div className="sk-nav-in">
        <Link href="/home" className="sk-brand" aria-label="Kisii University Digital Wellbeing home">
          <Image src="/brand/kisii-university-crest.png" alt="" width={496} height={455} unoptimized priority className="sk-brand-crest" />
          <span className="sk-brand-text">
            <span>KISII</span>
            <span>UNIVERSITY</span>
          </span>
        </Link>
        <span className="sk-nav-div" aria-hidden="true" />
        <span className="sk-nav-product">
          <span className="sm-digital">Digital</span> <span className="sk-wellbeing">Wellbeing</span>
        </span>

        <nav className="sk-menu" aria-label="Main">
          <ul>
            {nav.items.map((it) => (
              <li key={it.label} className="sk-menu-item">
                {it.href ? (
                  <Link href={it.href} className={`sk-menu-btn${isActive(it) ? " is-active" : ""}`} aria-current={path === it.href ? "page" : undefined}>
                    <Icon name={it.icon} />
                    {it.label}
                  </Link>
                ) : (
                  <>
                    <button
                      type="button"
                      className={`sk-menu-btn${isActive(it) ? " is-active" : ""}`}
                      aria-expanded={open === it.label}
                      aria-haspopup="menu"
                      onClick={() => toggle(it.label)}
                    >
                      <Icon name={it.icon} />
                      {it.label}
                      <ChevronDown className="sk-chev" aria-hidden="true" />
                    </button>
                    {open === it.label && (
                      <ul className="sk-drop" role="menu">
                        {it.children!.map((c) => (
                          <li key={c.href} role="none">
                            <Link role="menuitem" href={c.href} className={path === c.href ? "is-active" : undefined}>
                              {c.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <span className="sk-nav-div sk-nav-div-r" aria-hidden="true" />
        <div className="sk-tools">
          <div className="sk-tool">
            <button
              type="button"
              className="sk-icon-btn"
              aria-label={`${nav.notificationsLabel}${unread ? ` (${unread})` : ""}`}
              aria-expanded={open === "bell"}
              onClick={() => {
                toggle("bell");
                if (unread) start(() => markNotificationsRead());
              }}
            >
              <Bell aria-hidden="true" fill="currentColor" />
              {unread > 0 && <span className="sk-badge">{unread}</span>}
            </button>
            {open === "bell" && (
              <div className="sk-pop sk-notes" role="dialog" aria-label={nav.notificationsLabel}>
                <p className="sk-pop-title">{nav.notificationsLabel}</p>
                {notifications.length === 0 ? (
                  <p className="sk-pop-empty">{nav.noNotifications}</p>
                ) : (
                  <ul>
                    {notifications.map((n) => (
                      <li key={n.id} className={n.unread ? "is-unread" : undefined}>
                        <Link href={n.href ?? "/home"}>
                          <strong>{n.title}</strong>
                          <span>{n.body}</span>
                          <time dateTime={n.at}>{n.at.slice(0, 10)}</time>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <div className="sk-tool">
            <button type="button" className="sk-icon-btn" aria-label={nav.accountLabel} aria-expanded={open === "user"} onClick={() => toggle("user")}>
              <UserRound aria-hidden="true" fill="currentColor" />
            </button>
            {open === "user" && (
              <div className="sk-pop sk-account" role="menu" aria-label={nav.accountLabel}>
                <Link role="menuitem" href="/my-requests">{nav.myRequests}</Link>
                <form action="/api/auth/signout" method="post">
                  <button role="menuitem" type="submit">{nav.signOut}</button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
