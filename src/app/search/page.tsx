import type { Metadata } from "next";
import Link from "next/link";
import { searchAll } from "@/lib/data";
import { toQuery, type SP } from "@/lib/params";
import { MODULES, MODULE_ORDER } from "@/lib/modules";
import type { Module } from "@/lib/types";
import { Container, EmptyState } from "@/components/section";
import { ListingCard } from "@/components/listing-card";
import { FilterBar } from "@/components/filters";
import { POPULAR } from "@/lib/config";
import { Search } from "lucide-react";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const q = await toQuery(searchParams);
  const type = q.type as Module | undefined;
  const results = await searchAll(q, type ? [type] : undefined);
  const counts = Object.fromEntries(MODULE_ORDER.map((m) => [m, results.filter((r) => r.module === m).length]));
  const base = new URLSearchParams(Object.entries(q).filter(([k]) => k !== "type").map(([k, v]) => [k, String(v)]));
  const withType = (t?: string) => { const p = new URLSearchParams(base); if (t) p.set("type", t); return `/search?${p}`; };

  return (
    <Container className="py-10">
      <div className="mx-auto max-w-3xl text-center">
        <p className="eyebrow text-brass">Search everything</p>
        <h1 className="display mt-2 text-5xl">{q.q ? <>Results for &ldquo;{q.q}&rdquo;</> : "Explore the marketplace"}</h1>
        <form action="/search" className="mt-6 flex items-center gap-3 border-b-2 border-forest pb-2">
          <Search className="h-5 w-5 text-forest" />
          <input name="q" defaultValue={String(q.q ?? "")} placeholder="Search stays, rentals, swaps, items, donations, services" className="w-full bg-transparent py-2 text-lg outline-none" />
          {type && <input type="hidden" name="type" value={type} />}
          <button className="text-[12px] font-semibold uppercase tracking-[0.14em] text-forest">Search</button>
        </form>
        <div className="mt-4 flex flex-wrap justify-center gap-2 text-[13px]">
          <span className="text-stone">Popular:</span>
          {POPULAR.slice(0, 5).map((p) => <Link key={p} href={`/search?q=${encodeURIComponent(p)}`} className="text-forest underline-offset-4 hover:underline">{p}</Link>)}
        </div>
      </div>

      <div className="no-scrollbar mt-10 flex gap-2 overflow-x-auto border-b border-line pb-3">
        <Link href={withType()} className={`shrink-0 px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.1em] ${!type ? "bg-forest text-ivory" : "bg-white border border-line"}`}>All</Link>
        {MODULE_ORDER.map((m) => (
          <Link key={m} href={withType(m)} className={`shrink-0 px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.1em] ${type === m ? "bg-forest text-ivory" : "bg-white border border-line"}`}>
            {MODULES[m].label} {!type && <span className="ml-1 opacity-60">{counts[m]}</span>}
          </Link>
        ))}
      </div>

      <div className="mt-8">
        <FilterBar total={results.length} defs={[
          { type: "range", label: "Price (PKR)", minKey: "min", maxKey: "max" },
          { type: "select", key: "condition", label: "Condition", options: [{ value: "new", label: "New" }, { value: "like_new", label: "Like new" }, { value: "good", label: "Good" }, { value: "fair", label: "Fair" }] },
          { type: "text", key: "location", label: "Location", placeholder: "e.g. SEECS, H-13" },
          { type: "toggles", label: "Trust", options: [{ key: "inspected", label: "Inspected only" }, { key: "verified", label: "Verified" }] },
        ]}>
          {results.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 xl:grid-cols-4 lg:gap-x-6">
              {results.map((l) => <ListingCard key={`${l.module}-${l.id}`} l={l} showKind />)}
            </div>
          ) : (
            <EmptyState title="Nothing found — yet" body="Try a broader term, or list what you're looking for as a swap request so others can find you." action={<Link href="/sell?type=swap" className="text-[12px] font-semibold uppercase tracking-[0.14em] text-forest underline underline-offset-4">Post a swap request</Link>} />
          )}
        </FilterBar>
      </div>
    </Container>
  );
}
