// src/components/staff/StaffShell.tsx — the frame of every admin and helper page:
/* eslint-disable @next/next/no-img-element -- small uploaded photos served by /media; next/image adds nothing here */
// top bar (crest, product name, search, View Student Site, bell, account), left sidebar, footer, floating Get Help.
import Link from "next/link";
import { Headphones } from "lucide-react";
import Icon from "./Icon";
import NavLinks from "./NavLinks";
import { Account, Bell, MenuButton } from "./TopBarMenus";
import UrgentSupportProvider from "@/components/urgent/UrgentSupportProvider";
import UrgentLink from "@/components/urgent/UrgentLink";
import type { UrgentSupportData } from "@/lib/urgent-support";
import "./staff.css";

type Link_ = { label: string; href: string };

export type ShellProps = {
  areaTitle: string;
  nav: { label: string; icon: string; href: string }[];
  footerLinks: Link_[];
  words: { signOut: string; searchPlaceholder: string; viewStudentSite: string; notifications: string; noNotifications: string; markRead: string; menu: string; copyright: string; getHelp: string };
  crest: string;
  tagline: string;
  user: { name: string; photo: string | null };
  accountLinks: Link_[];
  notes: { id: string; title: string; body: string; href: string | null; unread: boolean; when: string }[];
  search: boolean;
  urgent: UrgentSupportData;
  children: React.ReactNode;
};

export default function StaffShell(p: ShellProps) {
  return (
    <UrgentSupportProvider data={p.urgent}>
      <div className="st">
        <header className="st-top">
          <MenuButton label={p.words.menu} />
          <Link href={p.nav[0].href} className="st-brand">
            <img src={p.crest} alt="Kisii University crest" width={64} height={56} />
            <span className="st-uni">KISII<br />UNIVERSITY</span>
          </Link>
          <span className="st-divider" aria-hidden="true" />
          <span className="st-product"><span className="st-digital">Digital</span> <span className="st-wellbeing">Wellbeing</span></span>
          {p.search ? (
            <form action="/admin/search" className="st-search" role="search">
              <Icon name="search" />
              <input type="search" name="q" placeholder={p.words.searchPlaceholder} aria-label={p.words.searchPlaceholder} maxLength={80} />
            </form>
          ) : <span className="st-search-gap" />}
          <a href="/home" target="_blank" rel="noopener" className="st-view">
            <Icon name="external" />
            <span>{p.words.viewStudentSite}</span>
          </a>
          <Bell notes={p.notes} label={p.words.notifications} empty={p.words.noNotifications} markRead={p.words.markRead} />
          <Account name={p.user.name} photo={p.user.photo} links={p.accountLinks} signOut={p.words.signOut} />
        </header>

        <aside className="st-side" aria-label="Main menu">
          <p className="st-area">{p.areaTitle}</p>
          <nav><NavLinks items={p.nav} /></nav>
          <hr />
          <form action="/api/auth/signout" method="post">
            <button type="submit" className="st-signout"><Icon name="logout" /><span>{p.words.signOut}</span></button>
          </form>
        </aside>

        <div className="st-body">
          <span className="st-script" aria-hidden="true">{p.tagline}<svg viewBox="0 0 40 36"><path d="M20 33 C6 23 2 15 6 9 C10 3 17 4 20 10 C23 4 30 3 34 9 C38 15 34 23 20 33 Z" fill="none" stroke="currentColor" strokeWidth="2.4" /></svg></span>
          <main className="st-main">{p.children}</main>
        </div>

        <footer className="st-foot">
          <span>{p.words.copyright}</span>
          <nav aria-label="Footer">
            {p.footerLinks.map((l) => <Link key={l.href + l.label} href={l.href}>{l.label}</Link>)}
            <span className="st-foot-tag"><Icon name="heart" />{p.tagline}</span>
          </nav>
        </footer>

        <UrgentLink className="st-gethelp" hiddenWhenOpen>
          <Headphones aria-hidden="true" />
          {p.words.getHelp}
        </UrgentLink>
      </div>
    </UrgentSupportProvider>
  );
}
