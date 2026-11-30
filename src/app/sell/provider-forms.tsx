"use client";

import { createServiceAction, createStayAction } from "@/app/actions";
import { useUploadForm } from "@/lib/upload";
import { MODULES } from "@/lib/modules";
import { FieldError, Result, Submit } from "@/components/actions/shared";

const fileCls = "block w-full text-sm file:mr-3 file:border-0 file:bg-sage-mist file:px-4 file:py-2 file:text-[12px] file:font-semibold";

export function StayForm() {
  const { state, onSubmit, pending, uploading } = useUploadForm(createStayAction);
  if (state?.ok) return <div className="border border-line bg-white p-8"><p className="display text-3xl">Property submitted</p><div className="mt-4"><Result r={state} /></div></div>;
  const e = (n: string) => ({ id: n, name: n, "aria-invalid": !!state?.fieldErrors?.[n] });
  const facilities: [string, string][] = [["furnished", "Furnished"], ["attached_bath", "Attached bathroom"], ["air_conditioned", "AC"], ["wifi", "Wi-Fi"], ["laundry", "Laundry"], ["mess", "Mess / food"], ["power_backup", "Electricity backup"]];
  return (
    <form onSubmit={onSubmit} className="grid gap-5 border border-line bg-white p-5 sm:grid-cols-2 sm:p-8">
      <div className="sm:col-span-2"><label className="label" htmlFor="photos">Photos of rooms, washrooms and building</label><input id="photos" name="photos" type="file" accept="image/*" multiple className={fileCls} /><FieldError r={state} name="photos" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="name">Property / hostel name</label><input {...e("name")} className="field" /><FieldError r={state} name="name" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="description">Description</label><textarea {...e("description")} rows={4} className="field" /><FieldError r={state} name="description" /></div>
      <div><label className="label" htmlFor="gender">For</label><select {...e("gender")} className="field"><option value="boys">Boys</option><option value="girls">Girls</option><option value="mixed">Anyone / private</option></select></div>
      <div><label className="label" htmlFor="room_type">Room type</label><select {...e("room_type")} className="field"><option value="single">Single</option><option value="shared">Shared</option><option value="private">Private</option><option value="paying_guest">Paying guest</option></select></div>
      <div><label className="label" htmlFor="term">Stay length</label><select {...e("term")} className="field"><option value="long">Long-term</option><option value="short">Short-term</option><option value="both">Both</option></select></div>
      <div><label className="label" htmlFor="available_from">Available from</label><input {...e("available_from")} type="date" className="field" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="address">Address</label><input {...e("address")} className="field" /><FieldError r={state} name="address" /></div>
      <div><label className="label" htmlFor="area">Sector / area</label><input {...e("area")} className="field" placeholder="e.g. H-13" /><FieldError r={state} name="area" /></div>
      <div><label className="label" htmlFor="distance_km">Distance from NUST gate (km)</label><input {...e("distance_km")} type="number" step="0.1" min={0} className="field" /></div>
      <div><label className="label" htmlFor="monthly_rent">Monthly rent (PKR)</label><input {...e("monthly_rent")} type="number" min={0} className="field" /><FieldError r={state} name="monthly_rent" /></div>
      <div><label className="label" htmlFor="security_deposit">Security deposit (PKR)</label><input {...e("security_deposit")} type="number" min={0} className="field" /></div>
      <div><label className="label" htmlFor="capacity">People per room</label><input {...e("capacity")} type="number" min={1} defaultValue={1} className="field" /></div>
      <div><label className="label" htmlFor="rooms_available">Rooms available now</label><input {...e("rooms_available")} type="number" min={0} defaultValue={1} className="field" /></div>
      <fieldset className="sm:col-span-2"><legend className="label">Facilities</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{facilities.map(([k, l]) => <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name={k} className="h-4 w-4 accent-forest" />{l}</label>)}</div>
      </fieldset>
      <div className="sm:col-span-2"><label className="label" htmlFor="security_notes">Security arrangements</label><input {...e("security_notes")} className="field" placeholder="Guard hours, CCTV, warden…" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="rules">Rules (one per line)</label><textarea {...e("rules")} rows={3} className="field" placeholder={"Entry closes at 10 pm\nNo smoking indoors"} /></div>
      <div className="sm:col-span-2"><Result r={state?.ok ? null : state} /></div>
      <div className="sm:col-span-2"><Submit pending={pending} className="sm:w-auto sm:px-10">{uploading ? "Uploading photos…" : "Submit property for review"}</Submit></div>
    </form>
  );
}

export function ServiceForm() {
  const { state, onSubmit, pending, uploading } = useUploadForm(createServiceAction);
  if (state?.ok) return <div className="border border-line bg-white p-8"><p className="display text-3xl">Service submitted</p><div className="mt-4"><Result r={state} /></div></div>;
  const e = (n: string) => ({ id: n, name: n, "aria-invalid": !!state?.fieldErrors?.[n] });
  return (
    <form onSubmit={onSubmit} className="grid gap-5 border border-line bg-white p-5 sm:grid-cols-2 sm:p-8">
      <div className="sm:col-span-2"><label className="label" htmlFor="name">Service name</label><input {...e("name")} className="field" placeholder="e.g. Sneaker deep clean" /><FieldError r={state} name="name" /></div>
      <div><label className="label" htmlFor="category">Category</label><select {...e("category")} className="field" defaultValue=""><option value="" disabled>Choose…</option>{MODULES.care.categories.map((c) => <option key={c}>{c}</option>)}</select><FieldError r={state} name="category" /></div>
      <div><label className="label" htmlFor="base_price">Starting price (PKR)</label><input {...e("base_price")} type="number" min={0} className="field" /><FieldError r={state} name="base_price" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="description">What&rsquo;s included</label><textarea {...e("description")} rows={4} className="field" /><FieldError r={state} name="description" /></div>
      <div><label className="label" htmlFor="duration_label">Typical duration</label><input {...e("duration_label")} className="field" placeholder="e.g. 48 hours" /><FieldError r={state} name="duration_label" /></div>
      <div><label className="label" htmlFor="availability">Availability</label><input {...e("availability")} className="field" placeholder="e.g. Mon – Sat" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="service_location">Where</label><input {...e("service_location")} className="field" placeholder="Pickup from hostels / drop-off at…" /><FieldError r={state} name="service_location" /></div>
      <div><label className="label" htmlFor="before">Example &ldquo;before&rdquo; photo</label><input id="before" name="before" type="file" accept="image/*" className={fileCls} /></div>
      <div><label className="label" htmlFor="after">Example &ldquo;after&rdquo; photo</label><input id="after" name="after" type="file" accept="image/*" className={fileCls} /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="photos">More photos</label><input id="photos" name="photos" type="file" accept="image/*" multiple className={fileCls} /></div>
      <label className="flex items-start gap-2 text-sm sm:col-span-2"><input type="checkbox" name="requires_specialist" className="mt-1 h-4 w-4 accent-forest" />This involves opening or repairing electronics (needs a qualified technician — the admin must confirm before it goes live).</label>
      <div className="sm:col-span-2"><Result r={state?.ok ? null : state} /></div>
      <div className="sm:col-span-2"><Submit pending={pending} className="sm:w-auto sm:px-10">{uploading ? "Uploading photos…" : "Submit service for review"}</Submit></div>
    </form>
  );
}
