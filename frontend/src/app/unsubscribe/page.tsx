// /unsubscribe?t=<token> — the link at the bottom of every update email. One click on the button stops the emails.
import type { Metadata } from "next";
import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { db, schema } from "@/db";

export const metadata: Metadata = { title: "Unsubscribe | Kisii University Digital Wellbeing", robots: { index: false } };

async function stop(form: FormData) {
  "use server";
  const token = String(form.get("t") ?? "");
  if (/^[a-f0-9]{32}$/.test(token)) {
    (await db.update(schema.subscribers).set({ status: "UNSUBSCRIBED", unsubscribedAt: new Date() }).where(eq(schema.subscribers.token, token)).run());
  }
  redirect("/unsubscribe?done=1");
}

async function Body({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const sp = await searchParams;
  const token = typeof sp.t === "string" ? sp.t : "";
  if (sp.done === "1") return <p>You will not receive any more update emails. Thank you.</p>;
  return (
    <form action={stop}>
      <input type="hidden" name="t" value={token} />
      <p style={{ marginBottom: 20 }}>Stop receiving update emails from Kisii University Digital Wellbeing?</p>
      <button type="submit" style={{ height: 48, padding: "0 28px", borderRadius: 9999, border: 0, color: "#fff", fontWeight: 700, fontSize: 16, background: "linear-gradient(90deg,#7C3AED,#5B21F5)", cursor: "pointer" }}>Unsubscribe</button>
    </form>
  );
}

export default function UnsubscribePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#F5F4FD", fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#0A0E6B", padding: 24 }}>
      <div style={{ maxWidth: 520, padding: 32, borderRadius: 18, background: "#fff", boxShadow: "0 12px 30px rgba(30,20,120,.12)", textAlign: "center", fontSize: 18 }}>
        <h1 style={{ fontSize: 26, marginTop: 0 }}>Unsubscribe</h1>
        <Suspense fallback={null}><Body searchParams={searchParams} /></Suspense>
      </div>
    </main>
  );
}
