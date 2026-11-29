"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type FilterDef =
  | { type: "select"; key: string; label: string; options: { value: string; label: string }[] }
  | { type: "range"; label: string; minKey: string; maxKey: string; placeholder?: [string, string] }
  | { type: "toggles"; label: string; options: { key: string; label: string }[] }
  | { type: "date"; key: string; label: string }
  | { type: "text"; key: string; label: string; placeholder?: string };

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "score", label: "Inspection score" },
];

export function FilterBar({ defs, total, extraSorts = [], children }: { defs: FilterDef[]; total: number; extraSorts?: { value: string; label: string }[]; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  const set = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v == null || v === "") next.delete(k);
      else next.set(k, v);
    }
    start(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };
  const activeKeys = [...params.keys()].filter((k) => k !== "sort");

  const panel = (
    <div className="space-y-7">
      {defs.map((d) => (
        <fieldset key={d.label}>
          <legend className="eyebrow mb-3 text-charcoal">{d.label}</legend>
          {d.type === "select" && (
            <div className="flex flex-wrap gap-1.5">
              {d.options.map((o) => {
                const on = params.get(d.key) === o.value;
                return (
                  <button key={o.value} type="button" onClick={() => set({ [d.key]: on ? null : o.value })}
                    className={cn("border px-3 py-1.5 text-[13px] transition-colors", on ? "border-forest bg-forest text-ivory" : "border-line bg-white hover:border-forest")}>
                    {o.label}
                  </button>
                );
              })}
            </div>
          )}
          {d.type === "range" && (
            <div className="flex items-center gap-2">
              <input aria-label={`${d.label} minimum`} inputMode="numeric" className="field !py-2" placeholder={d.placeholder?.[0] ?? "Min"} defaultValue={params.get(d.minKey) ?? ""}
                onBlur={(e) => set({ [d.minKey]: e.target.value.replace(/\D/g, "") })} />
              <span className="text-stone">–</span>
              <input aria-label={`${d.label} maximum`} inputMode="numeric" className="field !py-2" placeholder={d.placeholder?.[1] ?? "Max"} defaultValue={params.get(d.maxKey) ?? ""}
                onBlur={(e) => set({ [d.maxKey]: e.target.value.replace(/\D/g, "") })} />
            </div>
          )}
          {d.type === "toggles" && (
            <div className="grid grid-cols-2 gap-2">
              {d.options.map((o) => (
                <label key={o.key} className="flex cursor-pointer items-center gap-2 text-[13px]">
                  <input type="checkbox" className="h-4 w-4 accent-forest" checked={params.get(o.key) === "1"} onChange={(e) => set({ [o.key]: e.target.checked ? "1" : null })} />
                  {o.label}
                </label>
              ))}
            </div>
          )}
          {d.type === "date" && (
            <input type="date" aria-label={d.label} className="field !py-2" defaultValue={params.get(d.key) ?? ""} onChange={(e) => set({ [d.key]: e.target.value })} />
          )}
          {d.type === "text" && (
            <input aria-label={d.label} className="field !py-2" placeholder={d.placeholder} defaultValue={params.get(d.key) ?? ""} onBlur={(e) => set({ [d.key]: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && set({ [d.key]: (e.target as HTMLInputElement).value })} />
          )}
        </fieldset>
      ))}
      {activeKeys.length > 0 && (
        <button type="button" onClick={() => start(() => router.replace(pathname, { scroll: false }))} className="text-[12px] font-semibold uppercase tracking-[0.12em] text-clay">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <>
      <div className="lg:grid lg:grid-cols-[250px_1fr] lg:gap-12">
        <aside className="hidden lg:block"><div className="sticky top-[96px]">{panel}</div></aside>
        <div>
          <div className="sticky top-[72px] z-20 -mx-4 mb-8 flex items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0">
            <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] lg:hidden">
              <SlidersHorizontal className="h-4 w-4" /> Filters {activeKeys.length > 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-forest text-[10px] text-ivory">{activeKeys.length}</span>}
            </button>
            <p className={cn("text-sm text-stone transition-opacity", pending && "opacity-50")} aria-live="polite">{total} {total === 1 ? "result" : "results"}</p>
            <label className="flex items-center gap-2 text-sm">
              <span className="hidden text-stone sm:inline">Sort by</span>
              <select className="border border-line bg-white px-3 py-2 text-[13px]" value={params.get("sort") ?? "newest"} onChange={(e) => set({ sort: e.target.value })}>
                {[...SORTS, ...extraSorts].map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>
          <div className={cn("transition-opacity", pending && "opacity-60")}>{children}</div>
        </div>
      </div>
      {/* mobile sheet */}
      <div className={cn("fixed inset-0 z-50 lg:hidden", open ? "visible" : "invisible")}>
        <div className={cn("absolute inset-0 bg-charcoal/40 transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <div role="dialog" aria-label="Filters" className={cn("absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto bg-paper p-5 transition-transform duration-300", open ? "translate-y-0" : "translate-y-full")}>
          <div className="mb-5 flex items-center justify-between"><p className="display text-2xl">Filters</p><button onClick={() => setOpen(false)} aria-label="Close filters"><X className="h-5 w-5" /></button></div>
          {panel}
          <button onClick={() => setOpen(false)} className="mt-8 h-12 w-full bg-forest text-[12px] font-semibold uppercase tracking-[0.14em] text-ivory">Show {total} results</button>
        </div>
      </div>
    </>
  );
}
