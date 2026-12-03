// src/components/seeker/BookForm.tsx — the request form. Sends to createSupportRequest (server).
"use client";

import { useActionState } from "react";
import { Send } from "lucide-react";
import { createSupportRequest, type RequestState } from "@/app/(seeker)/actions";

type B = {
  kindLabel: string; kinds: Record<string, string>; modeLabel: string; modes: Record<string, string>;
  timeLabel: string; timePlaceholder: string; messageLabel: string; messagePlaceholder: string;
  privacyNote: string; submit: string; urgentNote: string;
};

export default function BookForm({ b, initialKind }: { b: B; initialKind: string }) {
  const [state, action, pending] = useActionState<RequestState, FormData>(createSupportRequest, {});
  const start = Object.keys(b.kinds).includes(initialKind) ? initialKind : "COUNSELLING";
  return (
    <form action={action} className="sk-form" noValidate>
      <fieldset>
        <legend>{b.kindLabel}</legend>
        <div className="sk-chips">
          {Object.entries(b.kinds).map(([k, v]) => (
            <label key={k} className="sk-chip"><input type="radio" name="kind" value={k} defaultChecked={k === start} /><span>{v}</span></label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{b.modeLabel}</legend>
        <div className="sk-chips">
          {Object.entries(b.modes).map(([k, v], i) => (
            <label key={k} className="sk-chip"><input type="radio" name="mode" value={k} defaultChecked={i === 0} /><span>{v}</span></label>
          ))}
        </div>
      </fieldset>
      <label className="sk-field">
        <span>{b.timeLabel}</span>
        <input name="preferredTime" required maxLength={120} placeholder={b.timePlaceholder} aria-invalid={state.field === "preferredTime"} />
      </label>
      <label className="sk-field">
        <span>{b.messageLabel}</span>
        <textarea name="message" rows={5} maxLength={2000} placeholder={b.messagePlaceholder} aria-invalid={state.field === "message"} />
      </label>
      <p className="sk-note">{b.privacyNote}</p>
      {state.error && <p className="sk-error" role="alert">{state.error}</p>}
      <button type="submit" className="sk-btn sk-btn-grad" disabled={pending}><Send aria-hidden="true" fill="currentColor" />{b.submit}</button>
      <p className="sk-note sk-note-urgent">{b.urgentNote}</p>
    </form>
  );
}
