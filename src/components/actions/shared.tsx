"use client";

import Link from "next/link";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";
import type { ActionResult } from "@/app/actions";
import { cn } from "@/lib/utils";

export function Result({ r }: { r: ActionResult | null }) {
  if (!r) return null;
  if (r.ok) {
    return (
      <div role="status" className="border border-forest/30 bg-sage-mist p-4 text-sm">
        <p className="flex items-center gap-2 font-semibold text-forest"><CheckCircle2 className="h-4 w-4" /> {r.demo ? "Saved (demo)" : "Done"}</p>
        {r.message && <p className="mt-1 text-charcoal/80">{r.message}</p>}
        <Link href="/dashboard?tab=requests" className="mt-2 inline-block text-[12px] font-semibold uppercase tracking-[0.12em] text-forest underline underline-offset-4">Track in dashboard</Link>
      </div>
    );
  }
  if (!r.error) return null;
  return (
    <div role="alert" className={cn("flex gap-2 border p-4 text-sm", r.demo ? "border-brass/40 bg-beige/50" : "border-clay/40 bg-clay/5 text-clay")}>
      {r.demo ? <Info className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
      <p>{r.error}</p>
    </div>
  );
}

export function FieldError({ r, name }: { r: ActionResult | null; name: string }) {
  const m = r?.fieldErrors?.[name];
  return m ? <p className="mt-1 text-xs text-clay" id={`${name}-error`}>{m}</p> : null;
}

export function Submit({ pending, children, className }: { pending: boolean; children: React.ReactNode; className?: string }) {
  return (
    <button type="submit" disabled={pending} className={cn("inline-flex h-12 w-full items-center justify-center gap-2 bg-forest text-[12px] font-semibold uppercase tracking-[0.14em] text-ivory transition hover:bg-forest-deep disabled:opacity-60", className)}>
      {pending && <span className="h-4 w-4 animate-spin rounded-full border-2 border-ivory/40 border-t-ivory" />}
      {children}
    </button>
  );
}

export function PrivacyNote() {
  return <p className="text-[11px] leading-relaxed text-stone">Your phone number stays private. It&rsquo;s shared with the other student only after your request is accepted.</p>;
}
