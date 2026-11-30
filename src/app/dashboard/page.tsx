import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/config";
import { getDashboard } from "@/lib/data/dashboard";
import { DashboardView } from "./dashboard-view";
import type { SP } from "@/lib/params";

export const metadata: Metadata = { title: "My NUSTStore" };
export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: SP }) {
  const tab = String((await searchParams).tab ?? "overview");
  if (!isSupabaseConfigured()) return <DashboardView demo data={null} initialTab={tab} />;
  const data = await getDashboard();
  if (!data) redirect("/login?next=/dashboard");
  return <DashboardView demo={false} data={data} initialTab={tab} />;
}
