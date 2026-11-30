import "server-only";
import { isSupabaseConfigured } from "@/lib/config";
import { getSupabase } from "@/lib/supabase/server";
import { reportScore, TEMPLATES } from "@/lib/inspection";
import type {
  CareService, DonateListing, InspectionReport, Listing, ListingQuery, Module, RentListing, SaleListing, StayListing, SwapListing, TemplateKey,
} from "@/lib/types";
import * as demo from "./demo";

export const dataSource = () => (isSupabaseConfigured() ? "supabase" : "demo") as "supabase" | "demo";

/* ------------------------------------------------------------ helpers */
export function listingPrice(l: Listing): number {
  switch (l.module) {
    case "stay": return l.monthlyRent;
    case "rent": return l.rates.day ?? (l.rates.week ? Math.round(l.rates.week / 7) : Math.round((l.rates.month ?? 0) / 30));
    case "sale": return l.price;
    case "swap": return l.estimatedValue ?? 0;
    case "donate": return 0;
    case "care": return l.price;
  }
}

/** Services that need a specialist are hidden until a qualified provider is confirmed. */
const publiclyOffered = (s: CareService) => !s.requiresSpecialist || s.specialistQualified;

function applyQuery<T extends Listing>(rows: T[], q: ListingQuery): T[] {
  let out = rows;
  if (q.q) {
    const terms = String(q.q).toLowerCase().split(/\s+/).filter(Boolean);
    out = out.filter((l) => {
      const hay = `${l.title} ${l.description} ${l.category} ${l.location}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }
  if (q.category) out = out.filter((l) => l.category.toLowerCase() === String(q.category).toLowerCase());
  const num = (v: unknown) => (v === undefined || v === null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
  const min = num(q.min), max = num(q.max);
  if (min != null) out = out.filter((l) => listingPrice(l) >= min);
  if (max != null) out = out.filter((l) => listingPrice(l) <= max);
  if (q.condition) out = out.filter((l) => "condition" in l && l.condition === q.condition);
  if (q.inspected === "1") out = out.filter((l) => reportScore(l.inspection) != null);
  if (q.verified === "1") out = out.filter((l) => l.owner.studentVerified || (l.module === "stay" && !!l.verifiedAt));
  if (q.location) out = out.filter((l) => l.location.toLowerCase().includes(String(q.location).toLowerCase()));

  // Stay-specific filters
  out = out.filter((l) => {
    if (l.module !== "stay") return true;
    if (q.gender && l.gender !== q.gender) return false;
    if (q.room && l.roomType !== q.room) return false;
    if (q.term && !(l.term === q.term || l.term === "both")) return false;
    if (q.distance && l.distanceKm > Number(q.distance)) return false;
    if (q.from && l.availableFrom > String(q.from)) return false;
    const f = l.facilities;
    const facilityKeys = ["furnished", "attachedBath", "ac", "wifi", "laundry", "mess", "backup", "security"] as const;
    for (const k of facilityKeys) if (q[k] === "1" && !f[k]) return false;
    if (q.furnished === "0" && f.furnished) return false;
    return true;
  });
  // Rent-specific
  out = out.filter((l) => {
    if (l.module !== "rent") return true;
    if (q.managed === "1" && !l.managed) return false;
    if (q.period === "day" && l.rates.day == null) return false;
    if (q.period === "week" && l.rates.week == null) return false;
    if (q.period === "month" && l.rates.month == null) return false;
    return true;
  });
  if (q.negotiable === "1") out = out.filter((l) => l.module !== "sale" || l.negotiable);

  const sort = q.sort ?? "newest";
  out = [...out].sort((a, b) => {
    if (sort === "price_asc") return listingPrice(a) - listingPrice(b);
    if (sort === "price_desc") return listingPrice(b) - listingPrice(a);
    if (sort === "score") return (reportScore(b.inspection) ?? 0) - (reportScore(a.inspection) ?? 0);
    if (sort === "distance" && a.module === "stay" && b.module === "stay") return a.distanceKm - b.distanceKm;
    return b.createdAt.localeCompare(a.createdAt);
  });
  return out;
}

/* ------------------------------------------------------------ supabase mappers */
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const owner = (p: Row | null) => ({
  id: p?.id ?? "", name: p?.full_name ?? "NUSTStore member", school: p?.school ?? undefined,
  studentVerified: !!p?.student_verified, memberSince: p?.created_at ?? new Date().toISOString(),
});
const storageUrl = (path: string) =>
  path.startsWith("http") ? path : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-media/${path}`;

function mapReport(r: Row | undefined): InspectionReport | null {
  if (!r) return null;
  return {
    id: r.id, templateKey: r.inspection_templates?.key as TemplateKey, status: r.status, inspectedOn: r.inspected_on,
    inspector: r.inspection_team || "NUSTStore Quality Team", notes: r.notes ?? "", photos: r.photos ?? [],
    criteria: (r.inspection_scores ?? []).map((s: Row) => ({
      key: s.inspection_criteria.key, label: s.inspection_criteria.label, weight: Number(s.inspection_criteria.weight), score: s.score, note: s.note,
    })),
  };
}
function reviewSummary(rows: Row[] | undefined) {
  const list = rows ?? [];
  return { average: list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : null, count: list.length };
}
/** Public, non-sensitive profile fields (name, school, verified badge) via the public_profiles view. */
async function ownersFor(ids: string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  const map = new Map<string, Row>();
  if (!unique.length) return map;
  const sb = (await getSupabase())!;
  const { data } = await sb.from("public_profiles").select("id,full_name,school,student_verified,created_at").in("id", unique);
  (data ?? []).forEach((p: Row) => map.set(p.id, p));
  return map;
}
const REPORT_SELECT = "inspection_reports(id,status,inspected_on,inspection_team,notes,photos,inspection_templates(key),inspection_scores(score,note,inspection_criteria(key,label,weight)))";

async function sbItems(type: "sale" | "rent" | "swap" | "donation"): Promise<Listing[]> {
  const sb = (await getSupabase())!;
  const extra = type === "swap" ? ",swap_listings(*)" : type === "donation" ? ",donations(*)" : type === "rent" ? ",rental_requests(start_date,end_date,status)" : "";
  const { data, error } = await sb
    .from("items")
    .select(`*,item_images(storage_path,position),reviews(rating),${REPORT_SELECT}${extra}`)
    .eq("listing_type", type)
    .in("status", ["active", "reserved", ...(type === "donation" ? ["completed"] : [])])
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  const owners = await ownersFor((data ?? []).map((r: Row) => r.owner_id));
  return (data ?? []).map((r: Row) => {
    r.owner = owners.get(r.owner_id) ?? null;
    const base = {
      id: r.id, title: r.title, category: r.category, description: r.description,
      images: (r.item_images ?? []).sort((a: Row, b: Row) => a.position - b.position).map((i: Row) => storageUrl(i.storage_path)),
      location: r.pickup_location, createdAt: r.created_at, owner: owner(r.owner), condition: r.condition,
      inspection: mapReport((r.inspection_reports ?? []).find((x: Row) => x.status === "approved")),
      reviews: reviewSummary(r.reviews),
    };
    if (type === "sale") return { ...base, module: "sale", price: r.price, originalPrice: r.original_price ?? undefined, negotiable: r.negotiable, purchaseDate: r.purchase_date ?? undefined } as SaleListing;
    if (type === "rent") return {
      ...base, module: "rent", rates: { day: r.rate_day ?? undefined, week: r.rate_week ?? undefined, month: r.rate_month ?? undefined },
      deposit: r.security_deposit ?? 0, instructions: r.rental_instructions ?? "", managed: r.managed_rental,
      booked: [], // filled from the public rental_booked_ranges view on the detail page
    } as RentListing;
    if (type === "swap") return { ...base, module: "swap", wants: r.swap_listings?.wanted_items ?? [], flexible: r.swap_listings?.open_to_offers ?? true, estimatedValue: r.swap_listings?.estimated_value ?? undefined } as SwapListing;
    return { ...base, module: "donate", availability: r.donations?.availability ?? "", requests: 0, completedAt: r.donations?.completed_at ?? null } as DonateListing;
  });
}

async function sbStays(): Promise<StayListing[]> {
  const sb = (await getSupabase())!;
  const { data, error } = await sb.from("accommodation_listings")
    .select(`*,reviews(rating),${REPORT_SELECT}`)
    .eq("status", "active").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const owners = await ownersFor((data ?? []).map((r: Row) => r.provider_id));
  (data ?? []).forEach((r: Row) => { r.owner = owners.get(r.provider_id) ?? null; });
  const label = { boys: "Boys' hostel", girls: "Girls' hostel", mixed: "Private room" } as const;
  return (data ?? []).map((r: Row) => ({
    id: r.id, module: "stay", title: r.name, category: r.room_type === "paying_guest" ? "Paying guest" : r.term === "short" ? "Short-term" : label[r.gender as keyof typeof label],
    description: r.description, images: (r.images ?? []).map(storageUrl), location: `${r.area}, Islamabad`, createdAt: r.created_at, owner: owner(r.owner),
    gender: r.gender, roomType: r.room_type, term: r.term, monthlyRent: r.monthly_rent, deposit: r.security_deposit, distanceKm: Number(r.distance_km ?? 0),
    capacity: r.capacity, roomsAvailable: r.rooms_available, availableFrom: r.available_from ?? r.created_at.slice(0, 10),
    facilities: { furnished: r.furnished, attachedBath: r.attached_bath, ac: r.air_conditioned, wifi: r.wifi, laundry: r.laundry, mess: r.mess, backup: r.power_backup, security: !!r.security_notes },
    securityNotes: r.security_notes ?? "", rules: r.rules ?? [], verifiedAt: r.verified_at,
    inspection: mapReport((r.inspection_reports ?? []).find((x: Row) => x.status === "approved")), reviews: reviewSummary(r.reviews),
  }));
}

async function sbServices(): Promise<CareService[]> {
  const sb = (await getSupabase())!;
  const { data, error } = await sb.from("cleaning_services")
    .select(`*,reviews(rating),${REPORT_SELECT}`).eq("status", "active");
  if (error) throw new Error(error.message);
  const owners = await ownersFor((data ?? []).map((r: Row) => r.provider_id));
  (data ?? []).forEach((r: Row) => { r.owner = owners.get(r.provider_id) ?? null; });
  return (data ?? []).map((r: Row) => ({
    id: r.id, module: "care", title: r.name, category: r.category, description: r.description, images: (r.images ?? []).map(storageUrl),
    location: r.service_location, createdAt: r.created_at, owner: owner(r.owner), price: r.base_price, duration: r.duration_label,
    provider: r.owner?.full_name ?? "", availability: r.availability ?? "", before: r.before_image ? storageUrl(r.before_image) : "", after: r.after_image ? storageUrl(r.after_image) : "",
    requiresSpecialist: r.requires_specialist, specialistQualified: r.specialist_qualified,
    inspection: mapReport((r.inspection_reports ?? []).find((x: Row) => x.status === "approved")), reviews: reviewSummary(r.reviews),
  }));
}

/* ------------------------------------------------------------ public API */
async function all(module: Module): Promise<Listing[]> {
  if (dataSource() === "demo") {
    const map: Record<Module, Listing[]> = {
      stay: demo.stays, rent: demo.rentals, swap: demo.swaps, sale: demo.sales,
      donate: demo.donations, care: demo.services.filter(publiclyOffered),
    };
    return map[module];
  }
  try {
    switch (module) {
      case "stay": return await sbStays();
      case "care": return (await sbServices()).filter(publiclyOffered);
      case "rent": return await sbItems("rent");
      case "sale": return await sbItems("sale");
      case "swap": return await sbItems("swap");
      case "donate": return await sbItems("donation");
    }
  } catch (e) {
    // Keep the site up if one query fails; the error is visible in the hosting logs.
    console.error(`[data] failed to load ${module}:`, (e as Error).message);
    return [];
  }
}

export async function getListings<M extends Module>(module: M, q: ListingQuery = {}) {
  const rows = await all(module);
  // donations already given away are kept for impact stats but not browsed
  const browsable = module === "donate" ? rows.filter((r) => !(r as DonateListing).completedAt) : rows;
  return applyQuery(browsable, q) as Extract<Listing, { module: M }>[];
}

export async function getListing<M extends Module>(module: M, id: string) {
  const rows = await all(module);
  const found = rows.find((r) => r.id === id) as Extract<Listing, { module: M }> | undefined;
  if (found && found.module === "rent" && dataSource() === "supabase") {
    const sb = (await getSupabase())!;
    const { data } = await sb.from("rental_booked_ranges").select("start_date,end_date").eq("item_id", id);
    (found as RentListing).booked = (data ?? []).map((b) => ({ start: b.start_date, end: b.end_date }));
  }
  return found ?? null;
}

export async function getCategories(module: Module) {
  const rows = await all(module);
  const counts = new Map<string, number>();
  rows.forEach((r) => counts.set(r.category, (counts.get(r.category) ?? 0) + 1));
  return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

export async function searchAll(q: ListingQuery, only?: Module[]) {
  const modules: Module[] = only?.length ? only : ["stay", "rent", "swap", "sale", "donate", "care"];
  const results = await Promise.all(modules.map((m) => getListings(m, q)));
  const flat = results.flat();
  const sort = q.sort ?? "newest";
  if (sort === "newest") flat.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return flat;
}

/** Impact numbers are computed from completed donations — never invented. */
export async function getDonationImpact() {
  if (dataSource() === "supabase") {
    const sb = (await getSupabase())!;
    const { data } = await sb.from("donation_impact").select("*").maybeSingle();
    return {
      listed: Number(data?.items_listed ?? 0), completed: Number(data?.successful_donations ?? 0),
      students: Number(data?.participating_students ?? 0), reused: Number(data?.items_reused ?? 0),
    };
  }
  const done = demo.donations.filter((d) => d.completedAt);
  return {
    listed: demo.donations.length, completed: done.length,
    students: new Set(done.map((d) => d.owner.id)).size + done.length, // donors + one recipient each
    reused: done.length,
  };
}

export async function getHomeData() {
  const [stays, rentals, swaps, sales, donations, services] = await Promise.all([
    getListings("stay"), getListings("rent"), getListings("swap"), getListings("sale"), getListings("donate"), getListings("care"),
  ]);
  const everything: Listing[] = [...stays, ...rentals, ...swaps, ...sales, ...donations, ...services];
  const trusted = everything.filter((l) => reportScore(l.inspection) != null)
    .sort((a, b) => (reportScore(b.inspection) ?? 0) - (reportScore(a.inspection) ?? 0));
  const recent = [...rentals, ...swaps, ...sales, ...donations].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const trending = [...rentals, ...sales, ...swaps].filter((l) => l.featured || l.reviews.count > 5);
  return { stays, rentals, swaps, sales, donations, services, trusted, recent, trending };
}

export { TEMPLATES };
export const demoReviews = demo.reviews;
