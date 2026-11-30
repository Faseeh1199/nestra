"use client";

import { useState, useTransition } from "react";
import { purchaseInquiryAction, type ActionResult } from "@/app/actions";
import { recordActivity } from "@/lib/local-store";
import { cn, formatPKR } from "@/lib/utils";
import { FieldError, PrivacyNote, Result, Submit } from "./shared";

export function PurchasePanel({ id, title, price, negotiable }: { id: string; title: string; price: number; negotiable: boolean }) {
  const [mode, setMode] = useState<"buy" | "offer">("buy");
  const [offer, setOffer] = useState(Math.round(price * 0.9));
  const [message, setMessage] = useState("Hi! Is this still available? I can collect on campus this week.");
  const [r, setR] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();

  if (r?.ok) return <Result r={r} />;
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const res = await purchaseInquiryAction({ itemId: id, offer: mode === "offer" ? offer : undefined, message });
        setR(res);
        if (res.ok && res.demo) recordActivity({ id: res.id!, kind: "purchase", title, detail: mode === "offer" ? `Offer ${formatPKR(offer)}` : `At asking price ${formatPKR(price)}`, href: `/shop/${id}` });
      });
    }}>
      {negotiable && (
        <div className="grid grid-cols-2 border border-line">
          {(["buy", "offer"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={cn("h-11 text-[12px] font-semibold uppercase tracking-[0.12em]", mode === m ? "bg-forest text-ivory" : "bg-white")}>
              {m === "buy" ? "Asking price" : "Make an offer"}
            </button>
          ))}
        </div>
      )}
      {mode === "offer" && (
        <div>
          <label className="label" htmlFor="offer">Your offer (PKR)</label>
          <input id="offer" type="number" min={0} step={100} className="field" value={offer} onChange={(e) => setOffer(Number(e.target.value))} />
          <p className="mt-1 text-[11px] text-stone">{Math.round((1 - offer / price) * 100)}% below asking</p>
        </div>
      )}
      <div>
        <label className="label" htmlFor="buy-msg">Message to seller</label>
        <textarea id="buy-msg" rows={3} className="field" value={message} onChange={(e) => setMessage(e.target.value)} aria-invalid={!!r?.fieldErrors?.message} />
        <FieldError r={r} name="message" />
      </div>
      <Result r={r} />
      <Submit pending={pending}>{mode === "offer" ? `Send offer · ${formatPKR(offer)}` : "Request to buy"}</Submit>
      <p className="text-[11px] text-stone">NUSTStore doesn&rsquo;t take online payments yet. Once the seller accepts, you&rsquo;ll arrange payment and pickup together.</p>
      <PrivacyNote />
    </form>
  );
}
