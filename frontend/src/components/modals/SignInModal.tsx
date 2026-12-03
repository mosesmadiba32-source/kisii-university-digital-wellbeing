// src/components/modals/SignInModal.tsx
// Sign In popup. Passwords are NEVER sent to or stored by this site:
// - "Continue with Google" goes to Google (switched on by NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true).
// - "Continue with Kisii University" and the "Sign In" button go to the university's own login page
//   (switched on by NEXT_PUBLIC_AUTH_KISII_ENABLED=true, after ICT connects it).
// - The email and password boxes are shown as designed but stay switched off.
"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { ArrowRight, EyeOff, Lock, Mail } from "lucide-react";
import content from "@/content/site-modals.json";
import { Brand, GoTo, GoogleMark, Wave } from "./parts";

const c = content.signin;
const GOOGLE_ON = process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true";
const KISII_ON = process.env.NEXT_PUBLIC_AUTH_KISII_ENABLED === "true";

function AuthButton({ on, href, className, children }: { on: boolean; href: string; className: string; children: ReactNode }) {
  return on ? (
    <a href={href} className={className}>{children}</a>
  ) : (
    <button type="button" className={className} disabled aria-disabled="true">{children}</button>
  );
}

export default function SignInModal({ mode, closeButton }: { mode: "overlay" | "page"; closeButton: ReactNode }) {
  return (
    <div className="si">
      {closeButton}
      <Brand prefix="si" />
      <h2 id="sm-signin-title" className="si-title">{c.title}</h2>
      <p className="si-sub">{c.subtitle}</p>

      <form className="si-form" onSubmit={(e) => e.preventDefault()} aria-describedby="sm-signin-title">
        <label className="si-field">
          <Mail className="si-field-icon" aria-hidden="true" strokeWidth={2.5} />
          <input type="email" placeholder={c.emailPlaceholder} aria-label={c.emailPlaceholder} disabled autoComplete="off" />
        </label>
        <label className="si-field">
          <Lock className="si-field-icon" aria-hidden="true" fill="currentColor" stroke="currentColor" />
          <input type="password" placeholder={c.passwordPlaceholder} aria-label={c.passwordPlaceholder} disabled autoComplete="off" />
          <EyeOff className="si-eye" aria-hidden="true" />
        </label>
        <div className="si-row">
          <label className="si-remember">
            <input type="checkbox" disabled />
            <span>{c.rememberMe}</span>
          </label>
          {c.forgotPasswordUrl ? (
            <a className="si-forgot" href={c.forgotPasswordUrl}>{c.forgotPassword}</a>
          ) : (
            <span className="si-forgot is-off" aria-disabled="true">{c.forgotPassword}</span>
          )}
        </div>
        <AuthButton on={KISII_ON} href="/api/auth/kisii" className="si-submit">
          {c.submit}
          <ArrowRight aria-hidden="true" />
        </AuthButton>
      </form>

      <div className="si-or" aria-hidden="true">
        <span />
        {c.or}
        <span />
      </div>

      <AuthButton on={GOOGLE_ON} href="/api/auth/google" className="si-alt">
        <span className="si-alt-mark"><GoogleMark /></span>
        {c.google}
      </AuthButton>
      <AuthButton on={KISII_ON} href="/api/auth/kisii" className="si-alt si-alt-kisii">
        <Image className="si-alt-crest" src="/brand/kisii-university-crest.png" alt="" width={496} height={455} unoptimized />
        {c.kisii}
      </AuthButton>

      <p className="si-foot">
        {c.noAccount}{" "}
        <GoTo to="started" mode={mode} className="si-link">{c.getStarted}</GoTo>
      </p>
      <Wave className="si-wave" variant="bottom" />
    </div>
  );
}
