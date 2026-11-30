import type { Metadata } from "next";
import Link from "next/link";
import { MODULES, MODULE_ORDER } from "@/lib/modules";
import { Container } from "@/components/section";
import { Photo } from "@/components/photo";

export const metadata: Metadata = { title: "How NUSTStore works" };

const FLOWS: Record<string, string[]> = {
  stay: ["Filter by distance, rent and facilities", "Read the inspection report and visit status", "Send an inquiry with your move-in date", "Provider accepts — contact details are shared", "Visit before paying any deposit"],
  rent: ["Pick dates on the live availability calendar", "See the estimated charge and deposit", "Send a rental request", "Lender accepts and confirms the booking", "Return on time and mark complete"],
  swap: ["List your item and what you'd like", "Browse and propose an exchange (+ optional cash)", "Both sides review the items", "Accept or decline", "Meet, swap and mark complete"],
  sale: ["Browse, filter and save favourites", "Request at asking price or make an offer", "Seller accepts — contact details are shared", "Meet on campus and pay in person", "Mark complete and review"],
  donate: ["List an item for free", "Students request it with a short note", "You pick one recipient", "Coordinate collection", "Mark the donation complete"],
  care: ["Choose a service and upload photos", "Pick a preferred date and time", "See the price estimate", "Provider confirms your slot", "Collect, then rate the service"],
};

export default function HowPage() {
  return (
    <Container className="py-14">
      <p className="eyebrow text-brass">How NUSTStore works</p>
      <h1 className="display mt-2 max-w-3xl text-6xl">Six services. One account. Clear steps.</h1>
      <p className="mt-4 max-w-2xl text-[15px] text-stone">NUSTStore uses structured requests instead of open chat. Every request has a status — pending, accepted, confirmed, completed — that both students can see, and the NUSTStore team can step in if something goes wrong.</p>
      <div className="mt-14 space-y-16">
        {MODULE_ORDER.map((k, i) => (
          <section key={k} className={`grid items-center gap-8 lg:grid-cols-2 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
            <Photo src={MODULES[k].image} alt={MODULES[k].banner} kind={k} className="aspect-[16/10]" />
            <div>
              <p className="eyebrow text-stone">0{i + 1}</p>
              <h2 className="display mt-1 text-4xl uppercase">{MODULES[k].banner}</h2>
              <ol className="mt-5 space-y-3">
                {FLOWS[k].map((s, j) => <li key={s} className="flex gap-4 border-b border-line pb-3 text-[15px]"><span className="display w-6 text-xl text-brass">{j + 1}</span>{s}</li>)}
              </ol>
              <Link href={MODULES[k].path} className="mt-6 inline-block text-[12px] font-semibold uppercase tracking-[0.14em] text-forest underline underline-offset-4">{MODULES[k].cta}</Link>
            </div>
          </section>
        ))}
      </div>
    </Container>
  );
}
