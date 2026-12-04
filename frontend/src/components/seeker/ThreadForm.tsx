// src/components/seeker/ThreadForm.tsx — reply box used by students (and, with other class names, by helpers).
"use client";

import { useActionState, useEffect, useRef } from "react";

type State = { error?: string };

export default function ThreadForm({ action, placeholder, send, className = "sk-reply" }: {
  action: (prev: State, form: FormData) => Promise<State>; placeholder: string; send: string; className?: string;
}) {
  const [state, formAction, pending] = useActionState<State, FormData>(action, {});
  const ref = useRef<HTMLFormElement>(null);
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending && !state.error) ref.current?.reset(); // clear the box after a successful send
    wasPending.current = pending;
  }, [pending, state.error]);
  return (
    <form ref={ref} action={formAction} className={className}>
      <textarea name="text" required maxLength={2000} rows={3} placeholder={placeholder} aria-label={placeholder} />
      {state.error && <p className="sk-sub-err" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending}>{send}</button>
    </form>
  );
}
