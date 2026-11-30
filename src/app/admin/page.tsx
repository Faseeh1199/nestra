import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { allowedEmailDomains, isSupabaseConfigured, SITE } from "@/lib/config";
import { getSessionUser, getSupabase } from "@/lib/supabase/server";
import { getListings, getDonationImpact } from "@/lib/data";
import { reportScore } from "@/lib/inspection";
import { MODULES } from "@/lib/modules";
import type { Listing } from "@/lib/types";
import { AdminView, type AdminData, type AdminListing } from "./admin-view";

export const metadata: Metadata = { title: "Admin & operations" };
export const dynamic = "force-dynamic";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const media = (p?: string) => (!p ? undefined : p.startsWith("http") ? p : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-media/${p}`);
const typePath: Record<string, string> = { sale: "/shop", rent: "/rent", swap: "/swap", donation: "/donate" };

function fromDemo(l: Listing, status = "active"): AdminListing {
  const price = l.module === "stay" ? l.monthlyRent : l.module === "sale" ? l.price : l.module === "care" ? l.price : l.module === "rent" ? l.rates.day ?? l.rates.week ?? l.rates.month ?? null : null;
  return {
    id: l.id, kind: l.module === "stay" ? "stay" : l.module === "care" ? "service" : "item", type: MODULES[l.module].label, title: l.title,
    description: l.description, category: l.category, price, image: l.images[0], owner: l.owner.name, ownerEmail: "", status,
    createdAt: l.createdAt, href: `${MODULES[l.module].path}/${l.id}`, verifiedAt: l.module === "stay" ? l.verifiedAt : undefined,
  };
}

export default async function AdminPage() {
  const demo = !isSupabaseConfigured();
  const [stays, rent, swap, sale, donate, care, impact] = await Promise.all([
    getListings("stay"), getListings("rent"), getListings("swap"), getListings("sale"), getListings("donate"), getListings("care"), getDonationImpact(),
  ]);
  const all = [...stays, ...rent, ...swap, ...sale, ...donate, ...care];
  const subjects = all.map((l) => ({ id: l.id, title: l.title, module: l.module, inspected: reportScore(l.inspection) != null, score: reportScore(l.inspection) }));

  if (demo) {
    const data: AdminData = {
      stats: { students: null, activeListings: all.length, pendingApprovals: 2, rentals: null, swaps: null, sales: null, donations: impact.listed, accommodation: stays.length, cleaning: null, completed: impact.completed },
      subjects,
      // two sample ads shown as "waiting for approval" so the workflow can be previewed
      pending: [fromDemo(sale[sale.length - 1], "pending_review"), fromDemo(rent[rent.length - 1], "pending_review")],
      listings: all.map((l) => fromDemo(l)),
      users: [...new Map(all.map((l) => [l.owner.id, l.owner])).values()].map((o) => ({
        id: o.id, name: o.name, email: "hidden in demo", school: o.school ?? "", registration: "", verified: o.studentVerified, suspended: false, roles: ["student"], createdAt: o.memberSince,
      })),
      cases: [],
      log: [],
      settings: { allowed_email_domains: allowedEmailDomains(), allowlisted_emails: [], whatsapp_community_url: SITE.whatsapp, support_email: SITE.supportEmail },
      me: { id: "demo", superAdmin: true },
    };
    return <AdminView demo data={data} />;
  }

  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  const isAdmin = user.roles.some((r) => r === "admin" || r === "super_admin");
  if (!isAdmin && !user.roles.includes("inspector")) redirect("/dashboard");
  const sb = (await getSupabase())!;
  const count = async (t: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    let q = sb.from(t).select("*", { count: "exact", head: true }); if (f) q = f(q); return (await q).count ?? 0;
  };
  const owner = "owner:profiles!items_owner_id_fkey(full_name,email)";
  const [students, rentals, swaps, sales, cleaning, done, items, accs, svcs, profiles, roles, disputes, reports, settings, logs] = await Promise.all([
    count("profiles"), count("rental_requests"), count("swap_proposals"), count("purchase_inquiries"), count("cleaning_bookings"),
    count("rental_requests", (q) => q.eq("status", "completed")),
    sb.from("items").select(`id,title,description,category,listing_type,status,price,rate_day,created_at,item_images(storage_path,position),${owner}`).order("created_at", { ascending: false }).limit(300),
    sb.from("accommodation_listings").select("id,name,description,area,monthly_rent,status,created_at,images,verified_at,owner:profiles!accommodation_listings_provider_id_fkey(full_name,email)").order("created_at", { ascending: false }),
    sb.from("cleaning_services").select("id,name,description,category,base_price,status,created_at,images,requires_specialist,specialist_qualified,owner:profiles!cleaning_services_provider_id_fkey(full_name,email)").order("created_at", { ascending: false }),
    sb.from("profiles").select("id,full_name,email,school,registration_number,student_verified,suspended,created_at").order("created_at", { ascending: false }).limit(500),
    sb.from("user_roles").select("user_id,role"),
    sb.from("disputes").select("id,context_type,description,status,resolution,created_at,opener:profiles!disputes_opened_by_fkey(full_name,email)").order("created_at", { ascending: false }).limit(100),
    sb.from("reports").select("id,subject_type,subject_id,reason,status,created_at,reporter:profiles!reports_reporter_id_fkey(full_name,email)").order("created_at", { ascending: false }).limit(100),
    sb.from("platform_settings").select("*").maybeSingle(),
    sb.from("activity_logs").select("id,action,entity_type,created_at").order("created_at", { ascending: false }).limit(30),
  ]);

  const listings: AdminListing[] = [
    ...(items.data ?? []).map((r: Row) => ({
      id: r.id, kind: "item" as const, type: r.listing_type, title: r.title, description: r.description, category: r.category,
      price: r.price ?? r.rate_day ?? null, image: media((r.item_images ?? []).sort((a: Row, b: Row) => a.position - b.position)[0]?.storage_path),
      owner: r.owner?.full_name ?? "", ownerEmail: r.owner?.email ?? "", status: r.status, createdAt: r.created_at, href: `${typePath[r.listing_type]}/${r.id}`,
    })),
    ...(accs.data ?? []).map((r: Row) => ({
      id: r.id, kind: "stay" as const, type: "accommodation", title: r.name, description: r.description, category: r.area, price: r.monthly_rent,
      image: media(r.images?.[0]), owner: r.owner?.full_name ?? "", ownerEmail: r.owner?.email ?? "", status: r.status, createdAt: r.created_at, href: `/stay/${r.id}`, verifiedAt: r.verified_at,
    })),
    ...(svcs.data ?? []).map((r: Row) => ({
      id: r.id, kind: "service" as const, type: "cleaning service", title: r.name, description: r.description, category: r.category, price: r.base_price,
      image: media(r.images?.[0]), owner: r.owner?.full_name ?? "", ownerEmail: r.owner?.email ?? "", status: r.status, createdAt: r.created_at, href: `/care/${r.id}`,
      specialist: r.requires_specialist ? Boolean(r.specialist_qualified) : undefined,
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const roleMap = new Map<string, string[]>();
  (roles.data ?? []).forEach((r: Row) => roleMap.set(r.user_id, [...(roleMap.get(r.user_id) ?? []), r.role]));
  const s = settings.data as Row | null;

  const data: AdminData = {
    stats: {
      students, activeListings: all.length, pendingApprovals: listings.filter((l) => l.status === "pending_review").length,
      rentals, swaps, sales, donations: impact.listed, accommodation: stays.length, cleaning, completed: done + impact.completed,
    },
    subjects,
    pending: listings.filter((l) => l.status === "pending_review"),
    listings,
    users: (profiles.data ?? []).map((p: Row) => ({
      id: p.id, name: p.full_name, email: p.email, school: p.school ?? "", registration: p.registration_number ?? "",
      verified: p.student_verified, suspended: p.suspended, roles: roleMap.get(p.id) ?? [], createdAt: p.created_at,
    })),
    cases: [
      ...(disputes.data ?? []).map((d: Row) => ({ id: d.id, table: "disputes" as const, title: `Dispute · ${d.context_type}`, body: d.description, status: d.status, by: d.opener?.full_name ?? "", byEmail: d.opener?.email ?? "", createdAt: d.created_at, resolution: d.resolution })),
      ...(reports.data ?? []).map((d: Row) => ({ id: d.id, table: "reports" as const, title: `Report · ${d.subject_type}`, body: d.reason, status: d.status, by: d.reporter?.full_name ?? "", byEmail: d.reporter?.email ?? "", createdAt: d.created_at })),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    log: (logs.data ?? []).map((l: Row) => ({ id: String(l.id), action: l.action, entity: l.entity_type, at: l.created_at })),
    settings: {
      allowed_email_domains: s?.allowed_email_domains ?? [], allowlisted_emails: s?.allowlisted_emails ?? [],
      whatsapp_community_url: s?.whatsapp_community_url ?? "", support_email: s?.support_email ?? "",
    },
    me: { id: user.id, superAdmin: user.roles.includes("super_admin"), inspectorOnly: !isAdmin },
  };
  return <AdminView demo={false} data={data} />;
}
