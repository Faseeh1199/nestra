import type { Metadata } from "next";
import { getListings } from "@/lib/data";
import { toQuery, type SP } from "@/lib/params";
import { BrowseLayout, CategoryChips, ModuleHero, categoryFilter, conditionFilter, priceRange, locationFilter } from "@/components/module-page";

export const metadata: Metadata = { title: "Buy & Sell — Pre-owned essentials at NUST" };

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const q = await toQuery(searchParams);
  const items = await getListings("sale", q);
  return (
    <>
      <ModuleHero module="sale" />
      <BrowseLayout module="sale" items={items}
        intro={<div className="mb-8"><CategoryChips module="sale" active={q.category as string} /></div>}
        defs={[
          categoryFilter("sale"), priceRange(), conditionFilter, locationFilter,
          { type: "toggles", label: "Options", options: [{ key: "negotiable", label: "Negotiable" }, { key: "inspected", label: "Inspected only" }, { key: "verified", label: "Verified students" }] },
        ]} />
    </>
  );
}
