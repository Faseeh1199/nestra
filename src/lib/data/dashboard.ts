import "server-only";
import { getSupabase, getSessionUser } from "@/lib/supabase/server";

export type ReqKind = "rental" | "swap" | "purchase" | "donation" | "stay" | "care";
export interface DashRequest {
  id: string; kind: ReqKind; direction: "in" | "out"; title: string; detail: string; status: string; createdAt: string; href?: string;
  counterpartId?: string;
  /** Revealed only after acceptance (database function get_contact_for). */
  contact?: string | null;
}
export interface DashData {
  profile: { full_name: string; email: string; school?: string; hostel?: string; registration_number?: string; contact_number?: string; student_verified: boolean } | null;
  roles: string[];
  listings: { id: string; kind: "item" | "stay" | "service"; title: string; type: string; status: string; createdAt: string; href: string; reason?: string | null }[];
  requests: DashRequest[];
  notifications: { id: string; title: string; body: string; createdAt: string; read: boolean; link?: string }[];
  reviews: { id: string; rating: number; body: string; createdAt: string }[];
}

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const path = { sale: "/shop", rent: "/rent", swap: "/swap", donation: "/donate" } as Record<string, string>;

export async function getDashboard(): Promise<DashData | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const sb = (await getSupabase())!;
  const uid = user.id;
  const [items, rentals, swaps, purchases, donReqs, stayInq, bookings, notes, reviews, stays, services] = await Promise.all([
    sb.from("items").select("id,title,listing_type,status,created_at,rejection_reason").eq("owner_id", uid).order("created_at", { ascending: false }),
    sb.from("rental_requests").select("id,status,created_at,start_date,end_date,estimated_total,borrower_id,items(id,title,owner_id)").order("created_at", { ascending: false }),
    sb.from("swap_proposals").select("id,status,created_at,offered_title,cash_difference,proposer_id,swap_listings(items(id,title,owner_id))").order("created_at", { ascending: false }),
    sb.from("purchase_inquiries").select("id,status,created_at,offer_amount,buyer_id,items(id,title,owner_id,price)").order("created_at", { ascending: false }),
    sb.from("donation_requests").select("id,status,created_at,reason,requester_id,donations(items(id,title,owner_id))").order("created_at", { ascending: false }),
    sb.from("accommodation_inquiries").select("id,status,created_at,move_in,student_id,accommodation_listings(id,name,provider_id)").order("created_at", { ascending: false }),
    sb.from("cleaning_bookings").select("id,status,created_at,preferred_at,estimated_price,student_id,item_description,cleaning_services(id,name,provider_id)").order("created_at", { ascending: false }),
    sb.from("notifications").select("*").eq("user_id", uid).order("created_at", { ascending: false }).limit(50),
    sb.from("reviews").select("id,rating,body,created_at").eq("author_id", uid),
    sb.from("accommodation_listings").select("id,name,status,created_at,rejection_reason").eq("provider_id", uid),
    sb.from("cleaning_services").select("id,name,status,created_at,rejection_reason").eq("provider_id", uid),
  ]);
  // RLS already limits rows to ones where the user is a party.
  const reqs: DashRequest[] = [
    ...(rentals.data ?? []).map((r: Row) => ({ id: r.id, kind: "rental" as const, direction: (r.borrower_id === uid ? "out" : "in") as "in" | "out", title: r.items?.title, detail: `${r.start_date} → ${r.end_date} · Rs. ${r.estimated_total}`, status: r.status, createdAt: r.created_at, href: `/rent/${r.items?.id}`, counterpartId: r.borrower_id === uid ? r.items?.owner_id : r.borrower_id })),
    ...(swaps.data ?? []).map((r: Row) => ({ id: r.id, kind: "swap" as const, direction: (r.proposer_id === uid ? "out" : "in") as "in" | "out", title: r.swap_listings?.items?.title, detail: `Offered: ${r.offered_title}${r.cash_difference ? ` · cash ${r.cash_difference}` : ""}`, status: r.status, createdAt: r.created_at, href: `/swap/${r.swap_listings?.items?.id}`, counterpartId: r.proposer_id === uid ? r.swap_listings?.items?.owner_id : r.proposer_id })),
    ...(purchases.data ?? []).map((r: Row) => ({ id: r.id, kind: "purchase" as const, direction: (r.buyer_id === uid ? "out" : "in") as "in" | "out", title: r.items?.title, detail: r.offer_amount ? `Offer Rs. ${r.offer_amount}` : `At asking price Rs. ${r.items?.price}`, status: r.status, createdAt: r.created_at, href: `/shop/${r.items?.id}`, counterpartId: r.buyer_id === uid ? r.items?.owner_id : r.buyer_id })),
    ...(donReqs.data ?? []).map((r: Row) => ({ id: r.id, kind: "donation" as const, direction: (r.requester_id === uid ? "out" : "in") as "in" | "out", title: r.donations?.items?.title, detail: r.reason, status: r.status, createdAt: r.created_at, href: `/donate/${r.donations?.items?.id}`, counterpartId: r.requester_id === uid ? r.donations?.items?.owner_id : r.requester_id })),
    ...(stayInq.data ?? []).map((r: Row) => ({ id: r.id, kind: "stay" as const, direction: (r.student_id === uid ? "out" : "in") as "in" | "out", title: r.accommodation_listings?.name, detail: `Move-in ${r.move_in}`, status: r.status, createdAt: r.created_at, href: `/stay/${r.accommodation_listings?.id}`, counterpartId: r.student_id === uid ? r.accommodation_listings?.provider_id : r.student_id })),
    ...(bookings.data ?? []).map((r: Row) => ({ id: r.id, kind: "care" as const, direction: (r.student_id === uid ? "out" : "in") as "in" | "out", title: r.cleaning_services?.name, detail: `${r.item_description} · Rs. ${r.estimated_price}`, status: r.status, createdAt: r.created_at, href: `/care/${r.cleaning_services?.id}`, counterpartId: r.student_id === uid ? r.cleaning_services?.provider_id : r.student_id })),
  ];
  // Reveal phone numbers only for accepted requests – the database decides.
  const accepted = [...new Set(reqs.filter((r) => ["accepted", "confirmed", "in_progress", "completed"].includes(r.status) && r.counterpartId).map((r) => r.counterpartId!))];
  const contacts = new Map<string, string | null>();
  await Promise.all(accepted.map(async (id) => {
    const { data } = await sb.rpc("get_contact_for", { other: id });
    contacts.set(id, (data as string | null) ?? null);
  }));
  reqs.forEach((r) => { if (r.counterpartId && contacts.has(r.counterpartId)) r.contact = contacts.get(r.counterpartId); });

  return {
    profile: user.profile as DashData["profile"],
    roles: user.roles,
    listings: [
      ...(items.data ?? []).map((i: Row) => ({ id: i.id, kind: "item" as const, reason: i.rejection_reason, title: i.title, type: i.listing_type, status: i.status, createdAt: i.created_at, href: `${path[i.listing_type]}/${i.id}` })),
      ...(stays.data ?? []).map((i: Row) => ({ id: i.id, kind: "stay" as const, reason: i.rejection_reason, title: i.name, type: "accommodation", status: i.status, createdAt: i.created_at, href: `/stay/${i.id}` })),
      ...(services.data ?? []).map((i: Row) => ({ id: i.id, kind: "service" as const, reason: i.rejection_reason, title: i.name, type: "service", status: i.status, createdAt: i.created_at, href: `/care/${i.id}` })),
    ],
    requests: reqs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    notifications: (notes.data ?? []).map((n: Row) => ({ id: n.id, title: n.title, body: n.body ?? "", createdAt: n.created_at, read: !!n.read_at, link: n.link ?? undefined })),
    reviews: (reviews.data ?? []).map((r: Row) => ({ id: r.id, rating: r.rating, body: r.body ?? "", createdAt: r.created_at })),
  };
}
