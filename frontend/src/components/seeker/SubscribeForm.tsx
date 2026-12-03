// src/components/seeker/SubscribeForm.tsx — footer "Stay Updated" form (needs the consent tick).
"use client";

import { useActionState } from "react";
import { subscribe, type SubscribeState } from "@/app/(seeker)/actions";

export default function SubscribeForm({ placeholder, button, consent, thanks }: { placeholder: string; button: string; consent: string; thanks: string }) {
  const [state, action, pending] = useActionState<SubscribeState, FormData>(subscribe, {});
  if (state.ok) return <p className="sk-sub-ok" role="status">{thanks}</p>;
  return (
    <form action={action} className="sk-sub">
      <div className="sk-sub-row">
        <input type="email" name="email" required placeholder={placeholder} aria-label={placeholder} autoComplete="email" />
        <button type="submit" disabled={pending}>{button}</button>
      </div>
      <label className="sk-sub-consent">
        <input type="checkbox" name="consent" required />
        {consent}
      </label>
      {state.error && <p className="sk-sub-err" role="alert">{state.error}</p>}
    </form>
  );
}
