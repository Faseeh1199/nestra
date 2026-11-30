"use client";

import { useEffect, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { createListingAction } from "@/app/actions";
import { useUploadForm } from "@/lib/upload";
import { MODULES } from "@/lib/modules";
import { recordActivity } from "@/lib/local-store";
import { FieldError, Result, Submit } from "@/components/actions/shared";
import { cn } from "@/lib/utils";

type T = "sale" | "rent" | "swap" | "donation";
const TYPES: { v: T; l: string; d: string }[] = [
  { v: "sale", l: "Sell", d: "Set a price" },
  { v: "rent", l: "Rent out", d: "Earn per day/week/month" },
  { v: "swap", l: "Swap", d: "Exchange for something" },
  { v: "donation", l: "Donate", d: "Give it away free" },
];
const catsFor = (t: T) => MODULES[t === "sale" ? "sale" : t === "donation" ? "donate" : t].categories;

export type ListingInitial = { id: string; type: T } & Partial<Record<string, string>>;

export function ListingForm({ initialType, initial }: { initialType: T; initial?: ListingInitial }) {
  const [type, setType] = useState<T>(initial?.type ?? initialType);
  const { state, onSubmit, pending, uploading } = useUploadForm(createListingAction);
  const [previews, setPreviews] = useState<string[]>([]);
  const [title, setTitle] = useState(initial?.title ?? "");
  const v = (k: string) => initial?.[k] ?? undefined;
  const editing = !!initial;

  useEffect(() => {
    if (state?.ok && state.demo) recordActivity({ id: state.id!, kind: "listing", title, detail: `New ${type} listing · awaiting review`, status: "pending_review" });
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state?.ok) return <div className="border border-line bg-white p-8"><p className="display text-3xl">{editing ? "Changes saved" : "Listing submitted"}</p><div className="mt-4"><Result r={state} /></div></div>;

  const err = (n: string) => ({ "aria-invalid": !!state?.fieldErrors?.[n], "aria-describedby": state?.fieldErrors?.[n] ? `${n}-error` : undefined });

  return (
    <form onSubmit={onSubmit} className="space-y-8 border border-line bg-white p-5 sm:p-8">
      <input type="hidden" name="type" value={type} />
      {editing && <input type="hidden" name="edit_id" value={initial.id} />}
      {editing && <p className="bg-sage-mist p-3 text-sm">Editing your ad. After saving, it goes back to the admin for a quick re-check before it&rsquo;s live again.</p>}
      <fieldset disabled={editing} className={editing ? "hidden" : ""}>
        <legend className="eyebrow mb-3">Listing type</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TYPES.map((t) => (
            <button key={t.v} type="button" onClick={() => setType(t.v)} aria-pressed={type === t.v}
              className={cn("border p-3 text-left transition", type === t.v ? "border-forest bg-forest text-ivory" : "border-line hover:border-forest")}>
              <p className="text-sm font-semibold">{t.l}</p><p className={cn("text-xs", type === t.v ? "text-ivory/75" : "text-stone")}>{t.d}</p>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="eyebrow mb-3">Photos</legend>
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-line bg-paper py-8 text-sm text-stone hover:border-forest">
          <ImagePlus className="h-6 w-6 text-forest" strokeWidth={1.5} />
          {editing ? "Upload new photos to replace the current ones (optional)" : "Add up to 8 photos — they're resized automatically"}
          <input name="photos" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => {
            previews.forEach(URL.revokeObjectURL);
            setPreviews([...(e.target.files ?? [])].slice(0, 8).map((f) => URL.createObjectURL(f)));
          }} />
        </label>
        <FieldError r={state} name="photos" />
        {previews.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {previews.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p} src={p} alt={`Preview ${i + 1}`} className="h-20 w-20 object-cover" />
            ))}
            <button type="button" onClick={() => setPreviews([])} className="grid h-20 w-20 place-items-center border border-line text-stone" aria-label="Clear previews"><X className="h-4 w-4" /></button>
          </div>
        )}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="title">Title</label>
          <input id="title" name="title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Casio fx-991EX, barely used" {...err("title")} />
          <FieldError r={state} name="title" />
        </div>
        <div>
          <label className="label" htmlFor="category">Category</label>
          <select id="category" name="category" className="field" defaultValue={v("category") ?? ""} {...err("category")}>
            <option value="" disabled>Choose…</option>
            {catsFor(type).map((c) => <option key={c}>{c}</option>)}
          </select>
          <FieldError r={state} name="category" />
        </div>
        <div>
          <label className="label" htmlFor="condition">Condition</label>
          <select id="condition" name="condition" className="field" defaultValue={v("condition") ?? "good"}>
            <option value="new">New</option><option value="like_new">Like new</option><option value="good">Good</option><option value="fair">Fair</option><option value="needs_repair">Needs repair</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" rows={5} className="field" defaultValue={v("description")} placeholder="Age, usage, any defects, what's included" {...err("description")} />
          <FieldError r={state} name="description" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="pickup_location">Pickup location</label>
          <input id="pickup_location" name="pickup_location" className="field" defaultValue={v("pickup_location")} placeholder="e.g. SEECS lobby, Fatima Hostel, Sector H-13" {...err("pickup_location")} />
          <FieldError r={state} name="pickup_location" />
        </div>
      </div>

      {type === "sale" && (
        <div className="grid gap-5 border-t border-line pt-6 sm:grid-cols-3">
          <div><label className="label" htmlFor="price">Asking price (PKR)</label><input id="price" name="price" type="number" min={0} className="field" defaultValue={v("price")} {...err("price")} /><FieldError r={state} name="price" /></div>
          <div><label className="label" htmlFor="original_price">Original price (optional)</label><input id="original_price" name="original_price" type="number" min={0} className="field" defaultValue={v("original_price")} /></div>
          <div><label className="label" htmlFor="purchase_date">Purchase date (optional)</label><input id="purchase_date" name="purchase_date" type="date" className="field" defaultValue={v("purchase_date")} /></div>
          <label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" name="negotiable" className="h-4 w-4 accent-forest" defaultChecked={v("negotiable") === "true"} /> Price is negotiable</label>
        </div>
      )}
      {type === "rent" && (
        <div className="grid gap-5 border-t border-line pt-6 sm:grid-cols-4">
          <div><label className="label" htmlFor="rate_day">Per day</label><input id="rate_day" name="rate_day" type="number" min={0} className="field" defaultValue={v("rate_day")} {...err("rate_day")} /></div>
          <div><label className="label" htmlFor="rate_week">Per week</label><input id="rate_week" name="rate_week" type="number" min={0} className="field" defaultValue={v("rate_week")} /></div>
          <div><label className="label" htmlFor="rate_month">Per month</label><input id="rate_month" name="rate_month" type="number" min={0} className="field" defaultValue={v("rate_month")} /></div>
          <div><label className="label" htmlFor="security_deposit">Deposit</label><input id="security_deposit" name="security_deposit" type="number" min={0} className="field" defaultValue={v("security_deposit")} /></div>
          <div className="sm:col-span-4"><FieldError r={state} name="rate_day" /></div>
          <div className="sm:col-span-4"><label className="label" htmlFor="rental_instructions">Rental instructions</label><textarea id="rental_instructions" name="rental_instructions" rows={2} className="field" defaultValue={v("rental_instructions")} placeholder="Pickup times, care instructions" /></div>
          <label className="flex items-center gap-2 text-sm sm:col-span-4"><input type="checkbox" name="managed_rental" className="h-4 w-4 accent-forest" defaultChecked={v("managed_rental") === "true"} /> Offer as a NUSTStore-managed rental (we hold the deposit and check returns)</label>
        </div>
      )}
      {type === "swap" && (
        <div className="grid gap-5 border-t border-line pt-6 sm:grid-cols-3">
          <div className="sm:col-span-2"><label className="label" htmlFor="wanted_items">What would you like in return?</label><input id="wanted_items" name="wanted_items" className="field" defaultValue={v("wanted_items")} placeholder="Comma-separated, e.g. Hibbeler Statics, scientific calculator" {...err("wanted_items")} /><FieldError r={state} name="wanted_items" /></div>
          <div><label className="label" htmlFor="estimated_value">Estimated value (optional)</label><input id="estimated_value" name="estimated_value" type="number" min={0} className="field" defaultValue={v("estimated_value")} /></div>
          <label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" name="open_to_offers" defaultChecked={v("open_to_offers") !== "false"} className="h-4 w-4 accent-forest" /> Open to other offers</label>
        </div>
      )}
      {type === "donation" && (
        <div className="border-t border-line pt-6">
          <label className="label" htmlFor="availability">When can it be collected?</label>
          <input id="availability" name="availability" className="field" defaultValue={v("availability")} placeholder="e.g. Weekdays after 4 pm, until 15 December" />
        </div>
      )}

      <Result r={state?.ok ? null : state} />
      <Submit pending={pending} className="sm:w-auto sm:px-10">{uploading ? "Uploading photos…" : editing ? "Save changes" : "Submit for review"}</Submit>
    </form>
  );
}
