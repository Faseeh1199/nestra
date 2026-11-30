"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Heart, Menu, Search, UserRound, X, ClipboardList, ChevronDown, ArrowRight, Plus } from "lucide-react";
import { MODULES, MODULE_ORDER } from "@/lib/modules";
import { POPULAR } from "@/lib/config";
import { useWishlist, useActivity } from "@/lib/local-store";
import { cn } from "@/lib/utils";
import { Photo } from "../photo";


export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="group flex flex-col items-start leading-none" aria-label="NUSTStore home">
      <span className={cn("display text-[30px] leading-none tracking-[0.04em]", light ? "text-ivory" : "text-forest")}>
        <span className="font-semibold">NUST</span><em className="font-normal">Store</em>
      </span>
      <span className={cn("mt-0.5 text-[8.5px] font-semibold uppercase tracking-[0.32em]", light ? "text-ivory/70" : "text-stone")}>Live Smart · Share More</span>
    </Link>
  );
}

export function Header({ signedIn, demo }: { signedIn: boolean; demo: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [searching, setSearching] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const wish = useWishlist();
  const activity = useActivity();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { setOpen(null); setMobile(false); setSearching(false); }, [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    document.body.style.overflow = mobile || searching ? "hidden" : "";
  }, [mobile, searching]);

  const hover = (k: string | null) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (k) setOpen(k); else closeTimer.current = setTimeout(() => setOpen(null), 120);
  };

  return (
    <>
      <header className={cn("sticky top-0 z-40 border-b bg-paper/95 backdrop-blur transition-shadow", scrolled ? "border-line shadow-[0_6px_24px_-18px_rgba(0,0,0,.35)]" : "border-transparent")}>
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center gap-4 px-4 sm:px-6 lg:px-10">
          <button className="-ml-2 p-2 lg:hidden" aria-label="Open menu" onClick={() => setMobile(true)}><Menu className="h-5 w-5" /></button>
          <div className="flex-1 lg:flex-none"><div className="flex justify-center lg:justify-start"><Logo /></div></div>

          <nav className="hidden flex-1 justify-center lg:flex" aria-label="Main">
            <ul className="flex items-center gap-1 xl:gap-2">
              {MODULE_ORDER.map((k) => {
                const m = MODULES[k];
                const active = pathname.startsWith(m.path);
                return (
                  <li key={k} onMouseEnter={() => hover(k)} onMouseLeave={() => hover(null)}>
                    <Link
                      href={m.path}
                      aria-expanded={open === k}
                      onFocus={() => hover(k)}
                      className={cn("relative inline-flex items-center gap-1 px-3 py-6 text-[12px] font-semibold uppercase tracking-[0.14em] transition-colors hover:text-forest",
                        active ? "text-forest" : "text-charcoal")}
                    >
                      {m.nav}
                      <ChevronDown className="h-3 w-3 opacity-50" />
                      <span className={cn("absolute inset-x-3 bottom-4 h-px bg-forest transition-transform origin-left", active || open === k ? "scale-x-100" : "scale-x-0")} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-0.5 sm:gap-1">
            <button onClick={() => setSearching(true)} className="p-2.5 hover:text-forest" aria-label="Search"><Search className="h-[19px] w-[19px]" strokeWidth={1.6} /></button>
            <Link href="/wishlist" className="relative hidden p-2.5 hover:text-forest sm:block" aria-label={`Wishlist (${wish.length})`}>
              <Heart className="h-[19px] w-[19px]" strokeWidth={1.6} />
              {wish.length > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-forest px-1 text-[9px] font-bold text-ivory">{wish.length}</span>}
            </Link>
            <Link href={signedIn || demo ? "/dashboard" : "/login"} className="p-2.5 hover:text-forest" aria-label="Account"><UserRound className="h-[19px] w-[19px]" strokeWidth={1.6} /></Link>
            {/* No online checkout is configured, so a request tracker replaces a shopping cart. */}
            <Link href="/dashboard?tab=requests" className="relative p-2.5 hover:text-forest" aria-label="My requests">
              <ClipboardList className="h-[19px] w-[19px]" strokeWidth={1.6} />
              {demo && activity.length > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brass px-1 text-[9px] font-bold text-white">{activity.length}</span>}
            </Link>
            <Link href="/sell" className="ml-2 hidden h-10 items-center gap-1.5 bg-forest px-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory hover:bg-forest-deep xl:inline-flex">
              <Plus className="h-3.5 w-3.5" /> List an item
            </Link>
          </div>
        </div>

        {/* Mega menu */}
        {MODULE_ORDER.map((k) => {
          const m = MODULES[k];
          return (
            <div
              key={k}
              onMouseEnter={() => hover(k)}
              onMouseLeave={() => hover(null)}
              className={cn("absolute inset-x-0 top-full hidden border-t border-line bg-paper shadow-[0_24px_40px_-30px_rgba(0,0,0,.4)] lg:block transition-all duration-200",
                open === k ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0")}
            >
              <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-10 px-10 py-10">
                <div className="col-span-3">
                  <p className="eyebrow text-brass">{m.banner}</p>
                  <p className="display mt-3 text-3xl leading-tight">{m.blurb.split("—")[0]}</p>
                  <Link href={m.path} className="mt-6 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-forest">{m.cta} <ArrowRight className="h-4 w-4" /></Link>
                </div>
                <div className="col-span-5">
                  <p className="eyebrow mb-4 text-stone">Categories</p>
                  <ul className="grid grid-cols-2 gap-x-8 gap-y-2.5">
                    {m.categories.map((c) => (
                      <li key={c}><Link className="link-underline text-[14px] hover:text-forest" href={`${m.path}?category=${encodeURIComponent(c)}`}>{c}</Link></li>
                    ))}
                    <li><Link className="text-[14px] font-semibold text-forest" href={`${m.path}?inspected=1`}>Inspected only</Link></li>
                  </ul>
                </div>
                <Link href={m.path} className="group col-span-4 block">
                  <Photo src={m.image} alt={m.banner} kind={k} className="aspect-[16/10] w-full" />
                  <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.14em]">Shop the edit <ArrowRight className="inline h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></p>
                </Link>
              </div>
            </div>
          );
        })}
      </header>

      {/* Mobile drawer */}
      <div className={cn("fixed inset-0 z-50 lg:hidden", mobile ? "visible" : "invisible")} aria-hidden={!mobile}>
        <div className={cn("absolute inset-0 bg-charcoal/40 transition-opacity", mobile ? "opacity-100" : "opacity-0")} onClick={() => setMobile(false)} />
        <aside role="dialog" aria-label="Menu" className={cn("absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-paper transition-transform duration-300", mobile ? "translate-x-0" : "-translate-x-full")}>
          <div className="flex h-[72px] items-center justify-between border-b border-line px-5">
            <Logo />
            <button onClick={() => setMobile(false)} aria-label="Close menu" className="p-2"><X className="h-5 w-5" /></button>
          </div>
          <nav className="flex-1 overflow-y-auto px-5 py-4">
            {MODULE_ORDER.map((k) => {
              const m = MODULES[k];
              return (
                <details key={k} className="group border-b border-line py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-[13px] font-semibold uppercase tracking-[0.14em]">
                    {m.nav}<ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <ul className="mb-3 grid grid-cols-2 gap-2 pl-1">
                    <li className="col-span-2"><Link href={m.path} className="text-sm font-semibold text-forest">View all {m.label}</Link></li>
                    {m.categories.map((c) => <li key={c}><Link href={`${m.path}?category=${encodeURIComponent(c)}`} className="text-sm text-stone">{c}</Link></li>)}
                  </ul>
                </details>
              );
            })}
            <div className="mt-6 grid gap-3 text-sm">
              <Link href="/sell" className="flex h-12 items-center justify-center gap-2 bg-forest text-[12px] font-semibold uppercase tracking-[0.14em] text-ivory"><Plus className="h-4 w-4" />List an item</Link>
              <Link href="/wishlist" className="flex items-center gap-3 py-2"><Heart className="h-4 w-4" /> Wishlist ({wish.length})</Link>
              <Link href="/dashboard" className="flex items-center gap-3 py-2"><UserRound className="h-4 w-4" /> My account</Link>
              <Link href="/trust" className="py-2 text-stone">Inspection & trust</Link>
              <Link href="/how-it-works" className="py-2 text-stone">How NUSTStore works</Link>
            </div>
          </nav>
        </aside>
      </div>

      <SearchOverlay open={searching} onClose={() => setSearching(false)} />

      {/* Mobile "Sell" button, always within thumb reach */}
      {!pathname.startsWith("/sell") && (
        <Link href="/sell" className="fixed bottom-5 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-forest px-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-ivory shadow-[0_10px_30px_-10px_rgba(0,0,0,.5)] xl:hidden">
          <Plus className="h-4 w-4" /> Sell
        </Link>
      )}
    </>
  );
}

function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 50); }, [open]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const go = (term: string) => { onClose(); router.push(`/search?q=${encodeURIComponent(term)}`); };
  const suggestions = q.length > 1 ? POPULAR.filter((p) => p.toLowerCase().includes(q.toLowerCase())) : [];
  return (
    <div className={cn("fixed inset-0 z-50", open ? "visible" : "invisible")} aria-hidden={!open}>
      <div className={cn("absolute inset-0 bg-charcoal/40 transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={onClose} />
      <div role="dialog" aria-label="Search NUSTStore" className={cn("absolute inset-x-0 top-0 bg-paper transition-transform duration-300", open ? "translate-y-0" : "-translate-y-full")}>
        <div className="mx-auto max-w-4xl px-5 py-8 md:py-12">
          <div className="flex items-center justify-between">
            <p className="eyebrow text-stone">Search all of NUSTStore</p>
            <button onClick={onClose} aria-label="Close search" className="p-2"><X className="h-5 w-5" /></button>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) go(q.trim()); }} className="mt-4 flex items-center gap-3 border-b-2 border-forest pb-3">
            <Search className="h-6 w-6 text-forest" strokeWidth={1.5} />
            <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Stays, calculators, sneaker cleaning…" className="display w-full bg-transparent text-3xl outline-none placeholder:text-stone/50 md:text-4xl" />
          </form>
          {suggestions.length > 0 && (
            <ul className="mt-4">
              {suggestions.map((s) => <li key={s}><button onClick={() => go(s)} className="py-1.5 text-[15px] hover:text-forest">{s}</button></li>)}
            </ul>
          )}
          <p className="eyebrow mt-8 text-stone">Popular on campus</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {POPULAR.map((p) => (
              <button key={p} onClick={() => go(p)} className="border border-line bg-white px-3.5 py-2 text-[13px] hover:border-forest hover:text-forest">{p}</button>
            ))}
          </div>
          <div className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {MODULE_ORDER.map((k) => (
              <Link key={k} href={MODULES[k].path} onClick={onClose} className="bg-sage-mist px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-sage-soft">{MODULES[k].nav}</Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
