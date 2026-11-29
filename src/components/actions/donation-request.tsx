"use client";

import { useState, useTransition } from "react";
import { requestDonationAction, type ActionResult } from "@/app/actions";
import { recordActivity } from "@/lib/local-store";
import { FieldError, PrivacyNote, Result, Submit } from "./shared";

export function DonationRequest({ id, title }: { id: string; title: string }) {
  const [reason, setReason] = useState("");
  const [r, setR] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  if (r?.ok) return <Result r={r} />;
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const res = await requestDonationAction({ itemId: id, reason });
        setR(res);
        if (res.ok && res.demo) recordActivity({ id: res.id!, kind: "donation", title, detail: reason.slice(0, 80), href: `/donate/${id}` });
      });
    }}>
      <div>
        <label className="label" htmlFor="reason">Why would this help you?</label>
        <textarea id="reason" rows={3} className="field" value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!r?.fieldErrors?.reason} placeholder="A sentence or two for the donor" />
        <FieldError r={r} name="reason" />
      </div>
      <Result r={r} />
      <Submit pending={pending}>Request this item</Submit>
      <p className="text-[11px] text-stone">The donor reviews all requests and chooses one recipient. Please only request what you&rsquo;ll use.</p>
      <PrivacyNote />
    </form>
  );
}
