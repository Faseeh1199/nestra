import Link from "next/link";
import type { Listing, Module } from "@/lib/types";
import { MODULES } from "@/lib/modules";
import { Container, EmptyState } from "./section";
import { Photo } from "./photo";
import { ListingCard } from "./listing-card";
import { FilterBar, type FilterDef } from "./filters";
import { Button } from "./ui/button";

export function ModuleHero({ module, title, children }: { module: Module; title?: string; children?: React.ReactNode }) {
  const m = MODULES[module];
  return (
    <section className="relative h-[46vh] min-h-[340px] overflow-hidden">
      <Photo src={m.image} alt={m.banner} kind={module} priority className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 bg-gradient-to-r from-forest-deep/85 via-forest-deep/45 to-transparent" />
      <Container className="relative flex h-full flex-col justify-end pb-10 text-ivory">
        <nav aria-label="Breadcrumb" className="mb-4 text-[11px] uppercase tracking-[0.16em] text-ivory/70"><Link href="/">Home</Link> / {m.label}</nav>
        <h1 className="display text-5xl uppercase tracking-[0.04em] md:text-7xl">{title ?? m.banner}</h1>
        <p className="mt-3 max-w-xl text-[15px] text-ivory/85">{m.blurb}</p>
        {children}
      </Container>
    </section>
  );
}

export function CategoryChips({ module, active }: { module: Module; active?: string }) {
  const m = MODULES[module];
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      <Link href={m.path} className={`shrink-0 border px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.1em] ${!active ? "border-forest bg-forest text-ivory" : "border-line bg-white hover:border-forest"}`}>All</Link>
      {m.categories.map((c) => (
        <Link key={c} href={`${m.path}?category=${encodeURIComponent(c)}`}
          className={`shrink-0 border px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.1em] ${active === c ? "border-forest bg-forest text-ivory" : "border-line bg-white hover:border-forest"}`}>{c}</Link>
      ))}
    </div>
  );
}

export function BrowseLayout({ module, items, defs, extraSorts, intro }: {
  module: Module; items: Listing[]; defs: FilterDef[]; extraSorts?: { value: string; label: string }[]; intro?: React.ReactNode;
}) {
  const m = MODULES[module];
  return (
    <Container className="py-10">
      {intro}
      <FilterBar defs={defs} total={items.length} extraSorts={extraSorts}>
        {items.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:gap-x-6 xl:grid-cols-4">
            {items.map((l, i) => <ListingCard key={l.id} l={l} priority={i < 4} />)}
          </div>
        ) : (
          <EmptyState
            title={`No ${m.noun}s match`}
            body="Try widening your price range or clearing a filter. New listings arrive every day."
            action={<Button asChild variant="outline"><Link href={m.path}>Clear filters</Link></Button>}
          />
        )}
      </FilterBar>
    </Container>
  );
}

export const priceRange = (label = "Price (PKR)"): FilterDef => ({ type: "range", label, minKey: "min", maxKey: "max" });
export const conditionFilter: FilterDef = {
  type: "select", key: "condition", label: "Condition (seller-stated)",
  options: [{ value: "new", label: "New" }, { value: "like_new", label: "Like new" }, { value: "good", label: "Good" }, { value: "fair", label: "Fair" }],
};
export const trustFilter: FilterDef = { type: "toggles", label: "Trust", options: [{ key: "inspected", label: "Inspected only" }, { key: "verified", label: "Verified students" }] };
export const categoryFilter = (module: Module): FilterDef => ({ type: "select", key: "category", label: "Category", options: MODULES[module].categories.map((c) => ({ value: c, label: c })) });
export const locationFilter: FilterDef = { type: "text", key: "location", label: "Location", placeholder: "e.g. SEECS, H-13" };
