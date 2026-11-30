"use client";

import { useMemo, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requestRentalAction, type ActionResult } from "@/app/actions";
import { estimateRental, daysBetween, overlaps, type Rates } from "@/lib/rental";
import { recordActivity } from "@/lib/local-store";
import { cn, formatPKR } from "@/lib/utils";
import { PrivacyNote, Result, Submit } from "./shared";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function RentalBooking({ id, title, rates, deposit, booked, managed }: {
  id: string; title: string; rates: Rates; deposit: number; booked: { start: string; end: string }[]; managed: boolean;
}) {
  const today = iso(new Date());
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [wantManaged, setWantManaged] = useState(managed);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startT] = useTransition();

  const isBooked = (d: string) => booked.some((b) => d >= b.start && d <= b.end);
  const days = useMemo(() => {
    const first = new Date(cursor); const offset = (first.getDay() + 6) % 7; // Monday first
    const n = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: n }, (_, i) => iso(new Date(cursor.getFullYear(), cursor.getMonth(), i + 1)))];
  }, [cursor]);

  const pick = (d: string) => {
    setResult(null);
    if (!start || (start && end)) { setStart(d); setEnd(null); return; }
    if (d < start) { setStart(d); return; }
    if (booked.some((b) => overlaps(start, d, b.start, b.end))) {
      setResult({ ok: false, error: "That range includes dates already booked. Choose a range without unavailable days." });
      return;
    }
    setEnd(d);
  };
  const n = start && end ? daysBetween(start, end) : start ? 1 : 0;
  const est = estimateRental(rates, n);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!start) { setResult({ ok: false, error: "Select your rental dates on the calendar." }); return; }
    const s = start, en = end ?? start;
    startT(async () => {
      const r = await requestRentalAction({ itemId: id, start: s, end: en, message, managed: wantManaged });
      setResult(r);
      if (r.ok && r.demo) recordActivity({ id: r.id!, kind: "rental", title, detail: `${s} → ${en} · est. ${formatPKR(est.total)}`, href: `/rent/${id}` });
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-3 border border-line bg-white text-center">
        {(["day", "week", "month"] as const).map((k) => (
          <div key={k} className="border-r border-line p-3 last:border-r-0">
            <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Per {k}</p>
            <p className="mt-1 font-semibold text-forest">{rates[k] != null ? formatPKR(rates[k]) : "—"}</p>
          </div>
        ))}
      </div>

      <div className="border border-line bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <button type="button" aria-label="Previous month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} className="p-1"><ChevronLeft className="h-4 w-4" /></button>
          <p className="text-sm font-semibold">{cursor.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>
          <button type="button" aria-label="Next month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} className="p-1"><ChevronRight className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wider text-stone">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {days.map((d, i) => {
            if (!d) return <span key={i} />;
            const past = d < today, taken = isBooked(d);
            const inRange = start && (end ? d >= start && d <= end : d === start);
            return (
              <button key={d} type="button" disabled={past || taken} onClick={() => pick(d)}
                aria-label={`${d}${taken ? " (booked)" : ""}`} aria-pressed={!!inRange}
                className={cn("aspect-square text-[13px] transition-colors",
                  past && "text-stone/40", taken && "bg-clay/10 text-clay/60 line-through",
                  !past && !taken && !inRange && "hover:bg-sage-mist",
                  inRange && "bg-forest text-ivory")}>
                {Number(d.slice(8))}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-stone">
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 bg-forest" />Selected</span>
          <span className="flex items-center gap-1.5"><span className="h-3 w-3 bg-clay/20" />Booked</span>
        </div>
      </div>

      <div className="space-y-2 border-y border-line py-4 text-sm">
        <div className="flex justify-between"><span className="text-stone">Dates</span><span>{start ? `${start}${end && end !== start ? ` → ${end}` : ""}` : "Select on calendar"}</span></div>
        <div className="flex justify-between"><span className="text-stone">Duration</span><span>{n ? `${n} day${n > 1 ? "s" : ""}` : "—"} {est.breakdown.length > 0 && <span className="text-stone">({est.breakdown.join(" + ")})</span>}</span></div>
        <div className="flex justify-between"><span className="text-stone">Refundable deposit</span><span>{formatPKR(deposit)}</span></div>
        <div className="flex justify-between pt-2 text-base font-semibold"><span>Estimated rental</span><span className="text-forest">{n ? formatPKR(est.total) : "—"}</span></div>
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-forest" checked={wantManaged} disabled={managed} onChange={(e) => setWantManaged(e.target.checked)} />
        <span><strong>Managed rental</strong> — the NUSTStore desk holds the deposit and checks the item at handover and return.{managed && " Required for this item."}</span>
      </label>
      <div>
        <label className="label" htmlFor="rent-msg">Message to lender (optional)</label>
        <textarea id="rent-msg" className="field" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Purpose, pickup time, anything they should know" />
      </div>
      <Result r={result} />
      <Submit pending={pending}>Request rental</Submit>
      <p className="text-[11px] text-stone">No payment now. Charges are confirmed by the lender and settled in person (or via the NUSTStore desk for managed rentals).</p>
      <PrivacyNote />
    </form>
  );
}
