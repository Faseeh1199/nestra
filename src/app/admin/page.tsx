import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/config";
import { getSessionUser, getSupabase } from "@/lib/supabase/server";
import { getListings, getDonationImpact } from "@/lib/data";
import { AdminView, type AdminData } from "./admin-view";
import { reportScore } from "@/lib/inspection";

export const metadata: Metadata = { title: "Admin & operations" };
export const dynamic = "force-dynamic";

async function count(table: string, filter?: (q: any) => any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const sb = (await getSupabase())!;
  let q = sb.from(table).select("*", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count: c } = await q;
  return c ?? 0;
}

export default async function AdminPage() {
  const demo = !isSupabaseConfigured();
  const [stays, rent, swap, sale, donate, care, impact] = await Promise.all([
    getListings("stay"), getListings("rent"), getListings("swap"), getListings("sale"), getListings("donate"), getListings("care"), getDonationImpact(),
  ]);
  const subjects = [...stays, ...rent, ...swap, ...sale, ...donate, ...care].map((l) => ({
    id: l.id, title: l.title, module: l.module, inspected: reportScore(l.inspection) != null, score: reportScore(l.inspection),
  }));

  let stats: AdminData["stats"];
  let log: AdminData["log"] = [];
  let pending: AdminData["pending"] = [];

  if (demo) {
    stats = {
      students: null, activeListings: subjects.length, pendingApprovals: null, rentals: null, swaps: null, sales: null,
      donations: impact.listed, accommodation: stays.length, cleaning: null, completed: impact.completed,
    };
  } else {
    const user = await getSessionUser();
    if (!user) redirect("/login?next=/admin");
    if (!user.roles.some((r) => ["admin", "super_admin", "inspector"].includes(r))) redirect("/dashboard");
    const sb = (await getSupabase())!;
    const [students, pendItems, pendStays, rentals, swaps, sales, cleaning, done] = await Promise.all([
      count("profiles"), count("items", (q) => q.eq("status", "pending_review")), count("accommodation_listings", (q) => q.eq("status", "pending_review")),
      count("rental_requests"), count("swap_proposals"), count("purchase_inquiries"), count("cleaning_bookings"),
      count("rental_requests", (q) => q.eq("status", "completed")),
    ]);
    stats = { students, activeListings: subjects.length, pendingApprovals: pendItems + pendStays, rentals, swaps, sales, donations: impact.listed, accommodation: stays.length, cleaning, completed: done + impact.completed };
    const [{ data: logs }, { data: pend }] = await Promise.all([
      sb.from("activity_logs").select("id,action,entity_type,created_at,details").order("created_at", { ascending: false }).limit(25),
      sb.from("items").select("id,title,listing_type,created_at").eq("status", "pending_review").limit(25),
    ]);
    log = (logs ?? []).map((l) => ({ id: String(l.id), action: l.action, entity: l.entity_type, at: l.created_at }));
    pending = (pend ?? []).map((p) => ({ id: p.id, title: p.title, type: p.listing_type, at: p.created_at }));
  }

  return <AdminView demo={demo} data={{ stats, subjects, log, pending }} />;
}
