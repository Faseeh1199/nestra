import type { Metadata } from "next";
import { getListings } from "@/lib/data";
import { toQuery, type SP } from "@/lib/params";
import { BrowseLayout, CategoryChips, ModuleHero, categoryFilter, conditionFilter, priceRange, locationFilter } from "@/components/module-page";

export const metadata: Metadata = { title: "Rent It — Borrow from fellow students" };

export default async function RentPage({ searchParams }: { searchParams: SP }) {
  const q = await toQuery(searchParams);
  const items = await getListings("rent", q);
  return (
    <>
      <ModuleHero module="rent" />
      <BrowseLayout module="rent" items={items}
        intro={<div className="mb-8"><CategoryChips module="rent" active={q.category as string} /></div>}
        defs={[
          categoryFilter("rent"),
          { type: "select", key: "period", label: "Rental period", options: [{ value: "day", label: "Daily" }, { value: "week", label: "Weekly" }, { value: "month", label: "Monthly" }] },
          priceRange("Daily rate (PKR)"),
          conditionFilter, locationFilter,
          { type: "toggles", label: "Options", options: [{ key: "managed", label: "Managed by NUSTStore" }, { key: "inspected", label: "Inspected only" }, { key: "verified", label: "Verified students" }] },
        ]} />
    </>
  );
}
