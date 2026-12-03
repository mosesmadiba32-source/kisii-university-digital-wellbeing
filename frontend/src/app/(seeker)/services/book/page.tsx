// /services/book — Book a Session / Get Help Now request form.
import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import BookForm from "@/components/seeker/BookForm";
import { SmallFooter } from "@/components/seeker/Footers";
import { getContent } from "@/lib/server/content";

export const instant = false; // per-student page, rendered at request time

export const metadata: Metadata = { title: "Book a Session | Kisii University Digital Wellbeing" };

export default async function BookPage({ searchParams }: { searchParams: Promise<{ kind?: string; sent?: string }> }) {
  const { kind, sent } = await searchParams;
  const [b, footer] = await Promise.all([getContent("seeker.book"), getContent("seeker.footer")]);
  return (
    <main>
      <div className="sk-formpage">
        <section className="sk-panel sk-form-panel">
          <h1 className="sk-h1">{b.title}</h1>
          <p className="sk-lead">{b.subtitle}</p>
          {sent ? (
            <div className="sk-sent" role="status">
              <CheckCircle2 aria-hidden="true" fill="#22C55E" stroke="#FFFFFF" />
              <p>{b.sent}</p>
              <Link href="/my-requests" className="sk-btn sk-btn-grad">{b.viewRequests}</Link>
            </div>
          ) : (
            <BookForm b={b} initialKind={kind ?? ""} />
          )}
        </section>
      </div>
      <SmallFooter f={footer} />
    </main>
  );
}
