import type { Metadata } from "next";
import { getListings } from "@/lib/data";
import { toQuery, type SP } from "@/lib/params";
import { BrowseLayout, CategoryChips, ModuleHero, categoryFilter, conditionFilter, trustFilter, locationFilter } from "@/components/module-page";

export const metadata: Metadata = { title: "Swap It — Exchange with fellow students" };

export default async function SwapPage({ searchParams }: { searchParams: SP }) {
  const q = await toQuery(searchParams);
  const items = await getListings("swap", q);
  return (
    <>
      <ModuleHero module="swap" />
      <BrowseLayout module="swap" items={items}
        intro={<div className="mb-8"><CategoryChips module="swap" active={q.category as string} /></div>}
        defs={[categoryFilter("swap"), conditionFilter, locationFilter, trustFilter]} />
    </>
  );
}
