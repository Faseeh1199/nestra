import type { Metadata } from "next";
import { getListings } from "@/lib/data";
import { toQuery, type SP } from "@/lib/params";
import { BrowseLayout, CategoryChips, ModuleHero, categoryFilter, priceRange } from "@/components/module-page";

export const metadata: Metadata = { title: "Clean & Care — Cleaning services for students" };

export default async function CarePage({ searchParams }: { searchParams: SP }) {
  const q = await toQuery(searchParams);
  const items = await getListings("care", q);
  return (
    <>
      <ModuleHero module="care" />
      <BrowseLayout module="care" items={items}
        intro={
          <>
            <div className="mb-6"><CategoryChips module="care" active={q.category as string} /></div>
            <p className="mb-8 text-sm text-stone">Electronics cleaning is offered only where a qualified technician has been confirmed by NUSTStore, and covers exterior cleaning unless stated.</p>
          </>
        }
        defs={[categoryFilter("care"), priceRange("Starting price (PKR)"), { type: "toggles", label: "Trust", options: [{ key: "inspected", label: "Quality-audited only" }] }]} />
    </>
  );
}
