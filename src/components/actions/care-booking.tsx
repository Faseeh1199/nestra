"use client";

import { useEffect, useState } from "react";
import { bookCleaningAction } from "@/app/actions";
import { useUploadForm } from "@/lib/upload";
import { recordActivity } from "@/lib/local-store";
import { formatPKR } from "@/lib/utils";
import { FieldError, Result, Submit } from "./shared";

export function CareBooking({ id, title, price }: { id: string; title: string; price: number }) {
  const { state, onSubmit, pending } = useUploadForm(bookCleaningAction, "private-uploads");
  const [qty, setQty] = useState(1);
  const [item, setItem] = useState("");
  const [when, setWhen] = useState("");
  useEffect(() => {
    if (state?.ok && state.demo) recordActivity({ id: state.id!, kind: "care", title, detail: `${qty} × ${item} · est. ${formatPKR(price * qty)}`, href: `/care/${id}` });
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  if (state?.ok) return <Result r={state} />;
  const minDate = new Date(Date.now() + 3600000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="serviceId" value={id} />
      <ol className="space-y-4">
        <li>
          <label className="label" htmlFor="item_description">1 · Item to clean</label>
          <div className="flex gap-2">
            <input id="item_description" name="item_description" className="field" value={item} onChange={(e) => setItem(e.target.value)} placeholder="e.g. White leather sneakers" aria-invalid={!!state?.fieldErrors?.item_description} />
            <select name="quantity" aria-label="Quantity" className="field !w-20" value={qty} onChange={(e) => setQty(Number(e.target.value))}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select>
          </div>
          <FieldError r={state} name="item_description" />
        </li>
        <li>
          <label className="label" htmlFor="photos">2 · Photos of the item</label>
          <input id="photos" name="photos" type="file" accept="image/*" multiple className="block w-full text-sm file:mr-3 file:border-0 file:bg-sage-mist file:px-4 file:py-2 file:text-[12px] file:font-semibold" />
        </li>
        <li>
          <label className="label" htmlFor="preferred_at">3 · Preferred date & time</label>
          <input id="preferred_at" type="datetime-local" min={minDate} className="field" value={when} onChange={(e) => setWhen(e.target.value)} aria-invalid={!!state?.fieldErrors?.preferred_at} />
          {/* send an absolute time so the server (UTC) stores the student's local time correctly */}
          <input type="hidden" name="preferred_at" value={when ? new Date(when).toISOString() : ""} />
          <FieldError r={state} name="preferred_at" />
        </li>
        <li>
          <label className="label" htmlFor="requirements">4 · Cleaning requirements</label>
          <textarea id="requirements" name="requirements" rows={3} className="field" placeholder="Stains, material, anything to avoid" />
        </li>
      </ol>
      <div className="flex items-center justify-between border-y border-line py-4">
        <span className="text-sm text-stone">Price estimate</span>
        <span className="text-lg font-semibold text-forest">{formatPKR(price * qty)}</span>
      </div>
      <Result r={state} />
      <Submit pending={pending}>Request booking</Submit>
      <p className="text-[11px] text-stone">The provider confirms the final price after seeing your item. You pay on completion — no advance payment through NUSTStore.</p>
    </form>
  );
}
