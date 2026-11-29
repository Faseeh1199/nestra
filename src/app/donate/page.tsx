import type { Metadata } from "next";
import Link from "next/link";
import { getDonationImpact, getListings, dataSource } from "@/lib/data";
import { toQuery, type SP } from "@/lib/params";
import { BrowseLayout, CategoryChips, ModuleHero, categoryFilter, conditionFilter, locationFilter } from "@/components/module-page";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Give It Away — Free items for NUST students" };

export default async function DonatePage({ searchParams }: { searchParams: SP }) {
  const q = await toQuery(searchParams);
  const [items, impact] = await Promise.all([getListings("donate", q), getDonationImpact()]);
  return (
    <>
      <ModuleHero module="donate">
        <div className="mt-6"><Button asChild variant="light"><Link href="/sell?type=donation">Donate an item</Link></Button></div>
      </ModuleHero>
      <section className="border-b border-line bg-ivory">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-line px-4 sm:px-6 md:grid-cols-4 lg:px-10">
          {[
            { n: impact.listed, l: "Items donated" }, { n: impact.completed, l: "Successful donations" },
            { n: impact.students, l: "Participating students" }, { n: impact.reused, l: "Items reused, not discarded" },
          ].map((s) => (
            <div key={s.l} className="px-4 py-8 text-center"><p className="display text-5xl text-forest">{s.n}</p><p className="mt-1 text-xs uppercase tracking-[0.12em] text-stone">{s.l}</p></div>
          ))}
        </div>
        <p className="pb-4 text-center text-[11px] text-stone">Computed from recorded, completed donations{dataSource() === "demo" ? " (sample dataset)" : ""}.</p>
      </section>
      <BrowseLayout module="donate" items={items}
        intro={<div className="mb-8"><CategoryChips module="donate" active={q.category as string} /></div>}
        defs={[categoryFilter("donate"), conditionFilter, locationFilter]} />
    </>
  );
}
