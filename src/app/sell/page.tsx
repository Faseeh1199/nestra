import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Sparkles } from "lucide-react";
import { Container } from "@/components/section";
import { ListingForm } from "./listing-form";
import { type SP } from "@/lib/params";

export const metadata: Metadata = { title: "List an item" };

export default async function SellPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const t = String(sp.type ?? "sale");
  const type = (["sale", "rent", "swap", "donation"].includes(t) ? t : "sale") as "sale" | "rent" | "swap" | "donation";
  return (
    <Container className="py-12">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="eyebrow text-brass">Create a listing</p>
          <h1 className="display mt-2 text-5xl">Give your things their next chapter.</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-stone">Sell, rent out, swap or donate in a few minutes. Every new listing is reviewed by the NESTRA team before it goes live.</p>
          <ul className="mt-8 space-y-3 text-sm">
            {["Use natural light and show any wear honestly", "Describe the condition — buyers see it labelled as seller-stated", "Want an inspection badge? Request one from your dashboard after approval"].map((t) => (
              <li key={t} className="border-l-2 border-sage pl-3">{t}</li>
            ))}
          </ul>
          <div className="mt-10 space-y-3">
            <p className="eyebrow text-stone">Providers</p>
            <Link href="/support?topic=accommodation-provider" className="flex items-center gap-3 border border-line bg-white p-4 text-sm hover:border-forest"><Building2 className="h-5 w-5 text-forest" /><span><strong>List accommodation</strong><br /><span className="text-stone">Apply to become an approved provider</span></span></Link>
            <Link href="/support?topic=cleaning-provider" className="flex items-center gap-3 border border-line bg-white p-4 text-sm hover:border-forest"><Sparkles className="h-5 w-5 text-forest" /><span><strong>Offer a cleaning service</strong><br /><span className="text-stone">Apply as a service provider</span></span></Link>
          </div>
        </div>
        <div className="lg:col-span-8"><ListingForm initialType={type} /></div>
      </div>
    </Container>
  );
}
