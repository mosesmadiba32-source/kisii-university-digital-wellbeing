// src/components/staff/TopBarMenus.tsx — the bell (notifications), the account menu and the phone menu button.
"use client";
/* eslint-disable @next/next/no-img-element -- small uploaded photos served by /media; next/image adds nothing here */

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import Icon from "./Icon";
import { markNotificationsRead } from "@/app/(seeker)/actions";

type Note = { id: string; title: string; body: string; href: string | null; unread: boolean; when: string };

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open, close]);
  return ref;
}

export function Bell({ notes, label, empty, markRead }: { notes: Note[]; label: string; empty: string; markRead: string }) {
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();
  const ref = useOutside(open, () => setOpen(false));
  const unread = notes.filter((n) => n.unread).length;
  return (
    <div className="st-menu" ref={ref}>
      <button type="button" className="st-bell" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name="bell" />
        {unread > 0 && <span className="st-badge">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="st-drop st-drop-notes" role="dialog" aria-label={label}>
          <div className="st-drop-head">
            <strong>{label}</strong>
            {unread > 0 && <button type="button" onClick={() => start(() => markNotificationsRead())}>{markRead}</button>}
          </div>
          {notes.length === 0 ? <p className="st-drop-empty">{empty}</p> : (
            <ul>
              {notes.map((n) => (
                <li key={n.id} className={n.unread ? "is-unread" : undefined}>
                  <Link href={n.href ?? "#"} onClick={() => setOpen(false)}>
                    <strong>{n.title}</strong>
                    {n.body && <span>{n.body}</span>}
                    <time>{n.when}</time>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function Account({ name, photo, links, signOut }: { name: string; photo: string | null; links: { label: string; href: string }[]; signOut: string }) {
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  return (
    <div className="st-menu" ref={ref}>
      <button type="button" className="st-account" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {photo ? <img src={photo} alt="" className="st-avatar" /> : <span className="st-avatar st-avatar-empty"><Icon name="user" /></span>}
        <span className="st-account-name">{name}</span>
        <Icon name="chevron" className="st-chev" />
      </button>
      {open && (
        <div className="st-drop st-drop-account">
          {links.map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</Link>)}
          <form action="/api/auth/signout" method="post"><button type="submit">{signOut}</button></form>
        </div>
      )}
    </div>
  );
}

/** Phone and tablet: opens and closes the sidebar. */
export function MenuButton({ label }: { label: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("st-nav-open", open);
    return () => document.documentElement.classList.remove("st-nav-open");
  }, [open]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if ((e.target as HTMLElement).closest(".st-side a")) setOpen(false); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  return (
    <button type="button" className="st-menubtn" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
      <Icon name={open ? "close" : "menu"} />
    </button>
  );
}
