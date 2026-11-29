"use client";

import { useActionState, useEffect, useState } from "react";
import { proposeSwapAction, type ActionResult } from "@/app/actions";
import { recordActivity } from "@/lib/local-store";
import { FieldError, PrivacyNote, Result, Submit } from "./shared";

export function SwapPropose({ id, title, wants }: { id: string; title: string; wants: string[] }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(proposeSwapAction, null);
  const [offer, setOffer] = useState("");
  const [cash, setCash] = useState(0);
  useEffect(() => {
    if (state?.ok && state.demo) recordActivity({ id: state.id!, kind: "swap", title, detail: `Offered: ${offer}${cash ? ` · cash ${cash > 0 ? "+" : ""}${cash}` : ""}`, href: `/swap/${id}` });
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state?.ok) return <Result r={state} />;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="itemId" value={id} />
      {wants.length > 0 && (
        <div>
          <p className="label">They&rsquo;d like</p>
          <div className="flex flex-wrap gap-1.5">
            {wants.map((w) => <button type="button" key={w} onClick={() => setOffer(w)} className="border border-line bg-white px-3 py-1.5 text-[13px] hover:border-forest">{w}</button>)}
          </div>
        </div>
      )}
      <div>
        <label className="label" htmlFor="offered_title">What are you offering?</label>
        <input id="offered_title" name="offered_title" className="field" value={offer} onChange={(e) => setOffer(e.target.value)} aria-invalid={!!state?.fieldErrors?.offered_title} placeholder="e.g. Hibbeler Statics, 13th ed." />
        <FieldError r={state} name="offered_title" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="offered_condition">Condition</label>
          <select id="offered_condition" name="offered_condition" className="field" defaultValue="good">
            <option value="new">New</option><option value="like_new">Like new</option><option value="good">Good</option><option value="fair">Fair</option><option value="needs_repair">Needs repair</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="cash_difference">Cash difference (PKR)</label>
          <input id="cash_difference" name="cash_difference" type="number" step={100} className="field" value={cash} onChange={(e) => setCash(Number(e.target.value))} />
        </div>
      </div>
      <p className="-mt-2 text-[11px] text-stone">{cash > 0 ? `You add ${cash} PKR on top of your item.` : cash < 0 ? `You ask for ${-cash} PKR on top of their item.` : "Straight swap — no cash."}</p>
      <div>
        <label className="label" htmlFor="offered_description">Describe your item</label>
        <textarea id="offered_description" name="offered_description" rows={3} className="field" placeholder="Edition, age, any wear" />
      </div>
      <div>
        <label className="label" htmlFor="photos">Photos of your item</label>
        <input id="photos" name="photos" type="file" accept="image/*" multiple className="block w-full text-sm file:mr-3 file:border-0 file:bg-sage-mist file:px-4 file:py-2 file:text-[12px] file:font-semibold" />
      </div>
      <div>
        <label className="label" htmlFor="message">Message (optional)</label>
        <textarea id="message" name="message" rows={2} className="field" />
      </div>
      <Result r={state} />
      <Submit pending={pending}>Propose exchange</Submit>
      <PrivacyNote />
    </form>
  );
}
