import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Sparkles, Tag } from "lucide-react";
import { Container } from "@/components/section";
import { isSupabaseConfigured } from "@/lib/config";
import { getSessionUser, getSupabase } from "@/lib/supabase/server";
import { ListingForm, type ListingInitial } from "./listing-form";
import { ServiceForm, StayForm } from "./provider-forms";
import { type SP } from "@/lib/params";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Sell or list" };
export const dynamic = "force-dynamic";

async function loadForEdit(id: string): Promise<ListingInitial | null> {
  const user = await getSessionUser();
  const sb = await getSupabase();
  if (!user || !sb) return null;
  const { data: r } = await sb.from("items").select("*,swap_listings(*),donations(*)").eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!r) return null;
  const str = (x: unknown) => (x == null ? undefined : String(x));
  return {
    id: r.id, type: r.listing_type, title: r.title, description: r.description, category: r.category, condition: r.condition,
    pickup_location: r.pickup_location, price: str(r.price), original_price: str(r.original_price), negotiable: str(r.negotiable),
    purchase_date: str(r.purchase_date), rate_day: str(r.rate_day), rate_week: str(r.rate_week), rate_month: str(r.rate_month),
    security_deposit: str(r.security_deposit), rental_instructions: str(r.rental_instructions), managed_rental: str(r.managed_rental),
    wanted_items: r.swap_listings?.wanted_items?.join(", "), estimated_value: str(r.swap_listings?.estimated_value),
    open_to_offers: str(r.swap_listings?.open_to_offers), availability: str(r.donations?.availability),
  };
}

export default async function SellPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const t = String(sp.type ?? "sale");
  const type = (["sale", "rent", "swap", "donation"].includes(t) ? t : "sale") as "sale" | "rent" | "swap" | "donation";
  const demo = !isSupabaseConfigured();
  const user = demo ? null : await getSessionUser();
  const roles = user?.roles ?? [];
  const canStay = demo || roles.includes("accommodation_provider");
  const canService = demo || roles.includes("cleaning_provider");
  const kind = String(sp.kind ?? "item");
  const editing = sp.edit ? await loadForEdit(String(sp.edit)) : null;

  const tabs = [
    { k: "item", l: "Sell, rent, swap or donate", I: Tag, show: true },
    { k: "stay", l: "Accommodation", I: Building2, show: canStay },
    { k: "service", l: "Cleaning service", I: Sparkles, show: canService },
  ].filter((x) => x.show);

  return (
    <Container className="py-12">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="eyebrow text-brass">{editing ? "Edit your ad" : "Create a listing"}</p>
          <h1 className="display mt-2 text-5xl">{editing ? "Update your ad." : "Give your things their next chapter."}</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-stone">Sell, rent out, swap or donate in a few minutes. Every new listing is checked by the NUSTStore team before it goes live — usually within a day.</p>
          <ul className="mt-8 space-y-3 text-sm">
            {["Use natural light and show any wear honestly", "Describe the condition — buyers see it labelled as seller-stated", "Your phone number stays private until you accept a request"].map((x) => (
              <li key={x} className="border-l-2 border-sage pl-3">{x}</li>
            ))}
          </ul>
          {(!canStay || !canService) && (
            <div className="mt-10 space-y-3">
              <p className="eyebrow text-stone">Businesses & providers</p>
              {!canStay && <Link href="/support?topic=accommodation-provider" className="flex items-center gap-3 border border-line bg-white p-4 text-sm hover:border-forest"><Building2 className="h-5 w-5 text-forest" /><span><strong>List accommodation</strong><br /><span className="text-stone">Apply to become an approved provider</span></span></Link>}
              {!canService && <Link href="/support?topic=cleaning-provider" className="flex items-center gap-3 border border-line bg-white p-4 text-sm hover:border-forest"><Sparkles className="h-5 w-5 text-forest" /><span><strong>Offer a cleaning service</strong><br /><span className="text-stone">Apply as a service provider</span></span></Link>}
            </div>
          )}
        </div>
        <div className="lg:col-span-8">
          {!editing && tabs.length > 1 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {tabs.map(({ k, l, I }) => (
                <Link key={k} href={`/sell?kind=${k}`} className={cn("inline-flex items-center gap-2 border px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.1em]", kind === k ? "border-forest bg-forest text-ivory" : "border-line bg-white hover:border-forest")}>
                  <I className="h-4 w-4" />{l}
                </Link>
              ))}
            </div>
          )}
          {demo && kind !== "item" && <p className="mb-4 bg-beige/60 p-3 text-sm">Preview: in the live site only approved providers see this form.</p>}
          {sp.edit && !editing && !demo && <p className="mb-4 bg-clay/10 p-3 text-sm text-clay">That ad couldn&rsquo;t be found in your account.</p>}
          {editing ? <ListingForm initialType={editing.type} initial={editing} />
            : kind === "stay" && canStay ? <StayForm />
            : kind === "service" && canService ? <ServiceForm />
            : <ListingForm initialType={type} />}
        </div>
      </div>
    </Container>
  );
}
