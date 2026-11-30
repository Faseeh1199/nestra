"use client";

import { useActionState, useEffect } from "react";
import { stayInquiryAction, type ActionResult } from "@/app/actions";
import { recordActivity } from "@/lib/local-store";
import { FieldError, PrivacyNote, Result, Submit } from "./shared";

export function StayInquiry({ id, title, availableFrom }: { id: string; title: string; availableFrom: string }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(stayInquiryAction, null);
  useEffect(() => {
    if (state?.ok && state.demo) recordActivity({ id: state.id!, kind: "stay", title, detail: "Accommodation inquiry", href: `/stay/${id}` });
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  if (state?.ok) return <Result r={state} />;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="listingId" value={id} />
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 sm:col-span-1">
          <label className="label" htmlFor="move_in">Move-in date</label>
          <input id="move_in" name="move_in" type="date" min={availableFrom} defaultValue={availableFrom} className="field" />
          <FieldError r={state} name="move_in" />
        </div>
        <div>
          <label className="label" htmlFor="duration_months">Months</label>
          <select id="duration_months" name="duration_months" className="field" defaultValue="6">
            {[1, 2, 3, 4, 5, 6, 9, 12].map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="occupants">Occupants</label>
          <select id="occupants" name="occupants" className="field" defaultValue="1">{[1, 2, 3].map((m) => <option key={m}>{m}</option>)}</select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="message">Introduce yourself</label>
        <textarea id="message" name="message" rows={3} className="field" placeholder="Your programme, year, and any questions for the provider" aria-invalid={!!state?.fieldErrors?.message} />
        <FieldError r={state} name="message" />
      </div>
      <Result r={state} />
      <Submit pending={pending}>Send inquiry</Submit>
      <p className="text-[11px] text-stone">Visit before paying any deposit. NUSTStore never asks you to pay a provider in advance.</p>
      <PrivacyNote />
    </form>
  );
}
