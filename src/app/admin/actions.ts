"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/config";
import { getSessionUser, getSupabase } from "@/lib/supabase/server";
import type { ActionResult } from "@/app/actions";

/** Every admin action re-checks the caller's role on the server (and RLS checks again in the database). */
async function requireStaff(superOnly = false) {
  if (!isSupabaseConfigured()) return { error: { ok: true, demo: true, message: "Demo mode: change shown in this browser only." } as ActionResult };
  const user = await getSessionUser();
  const ok = user?.roles.some((r) => (superOnly ? r === "super_admin" : r === "admin" || r === "super_admin"));
  if (!user || !ok) return { error: { ok: false, error: superOnly ? "Only a super admin can do this." : "Admins only." } as ActionResult };
  return { user, sb: (await getSupabase())! };
}

async function log(sb: NonNullable<Awaited<ReturnType<typeof getSupabase>>>, actor: string, action: string, entity: string, id: string | null, details: object = {}) {
  await sb.from("activity_logs").insert({ actor_id: actor, action, entity_type: entity, entity_id: id, details });
}

const TABLE = { item: "items", stay: "accommodation_listings", service: "cleaning_services" } as const;
type Kind = keyof typeof TABLE;

export async function moderateListingAction(input: { kind: Kind; id: string; decision: "approve" | "reject" | "hide" | "restore"; reason?: string }): Promise<ActionResult> {
  const s = await requireStaff(); if ("error" in s) return s.error!;
  if (input.decision === "reject" && !input.reason?.trim()) return { ok: false, error: "Give the seller a reason so they can fix the ad." };
  const status = { approve: "active", reject: "rejected", hide: "archived", restore: "active" }[input.decision];
  const patch: Record<string, unknown> = { status, rejection_reason: input.decision === "reject" ? input.reason!.trim() : null };
  const { error } = await s.sb.from(TABLE[input.kind]).update(patch).eq("id", input.id);
  if (error) return { ok: false, error: error.message };
  await log(s.sb, s.user.id, `listing.${input.decision}`, TABLE[input.kind], input.id, { reason: input.reason });
  revalidatePath("/", "layout");
  return { ok: true, message: { approve: "Approved — it's live now.", reject: "Rejected. The seller has been notified.", hide: "Hidden from the site.", restore: "Restored." }[input.decision] };
}

export async function deleteListingAction(input: { kind: Kind; id: string }): Promise<ActionResult> {
  const s = await requireStaff(); if ("error" in s) return s.error!;
  const { error } = await s.sb.from(TABLE[input.kind]).delete().eq("id", input.id);
  if (error) return { ok: false, error: error.message };
  await log(s.sb, s.user.id, "listing.delete", TABLE[input.kind], input.id);
  revalidatePath("/", "layout");
  return { ok: true, message: "Deleted permanently." };
}

export async function verifyStayAction(input: { id: string; verified: boolean }): Promise<ActionResult> {
  const s = await requireStaff(); if ("error" in s) return s.error!;
  const { error } = await s.sb.from("accommodation_listings").update(
    input.verified ? { verified_at: new Date().toISOString(), verified_by: s.user.id } : { verified_at: null, verified_by: null },
  ).eq("id", input.id);
  if (error) return { ok: false, error: error.message };
  await log(s.sb, s.user.id, input.verified ? "stay.verified" : "stay.unverified", "accommodation_listings", input.id);
  revalidatePath("/stay", "layout");
  return { ok: true, message: input.verified ? "Marked as visited & verified." : "Verification removed." };
}

export async function qualifySpecialistAction(input: { id: string; qualified: boolean }): Promise<ActionResult> {
  const s = await requireStaff(); if ("error" in s) return s.error!;
  const { error } = await s.sb.from("cleaning_services").update({ specialist_qualified: input.qualified }).eq("id", input.id);
  if (error) return { ok: false, error: error.message };
  await log(s.sb, s.user.id, "service.specialist", "cleaning_services", input.id, { qualified: input.qualified });
  return { ok: true };
}

export async function setStudentVerifiedAction(input: { userId: string; verified: boolean }): Promise<ActionResult> {
  const s = await requireStaff(); if ("error" in s) return s.error!;
  const { error } = await s.sb.from("profiles").update({ student_verified: input.verified }).eq("id", input.userId);
  if (error) return { ok: false, error: error.message };
  await log(s.sb, s.user.id, input.verified ? "user.verified" : "user.unverified", "profiles", input.userId);
  revalidatePath("/admin");
  return { ok: true, message: input.verified ? "Student verified." : "Verification removed." };
}

export async function suspendUserAction(input: { userId: string; suspended: boolean; reason?: string }): Promise<ActionResult> {
  const s = await requireStaff(); if ("error" in s) return s.error!;
  if (input.userId === s.user.id) return { ok: false, error: "You can't suspend yourself." };
  const { error } = await s.sb.from("profiles").update({ suspended: input.suspended, suspended_reason: input.suspended ? input.reason ?? null : null }).eq("id", input.userId);
  if (error) return { ok: false, error: error.message };
  if (input.suspended) await s.sb.from("items").update({ status: "paused" }).eq("owner_id", input.userId).eq("status", "active");
  await log(s.sb, s.user.id, input.suspended ? "user.suspended" : "user.unsuspended", "profiles", input.userId, { reason: input.reason });
  revalidatePath("/", "layout");
  return { ok: true, message: input.suspended ? "User suspended and their ads paused." : "Suspension lifted." };
}

const ROLES = ["seller", "accommodation_provider", "cleaning_provider", "inspector", "admin", "super_admin"] as const;
export async function setRoleAction(input: { userId: string; role: (typeof ROLES)[number]; grant: boolean }): Promise<ActionResult> {
  if (!ROLES.includes(input.role)) return { ok: false, error: "Unknown role." };
  const s = await requireStaff(input.role === "admin" || input.role === "super_admin"); if ("error" in s) return s.error!;
  if (!input.grant && input.userId === s.user.id && (input.role === "admin" || input.role === "super_admin")) return { ok: false, error: "You can't remove your own admin role." };
  const q = input.grant
    ? s.sb.from("user_roles").upsert({ user_id: input.userId, role: input.role, granted_by: s.user.id })
    : s.sb.from("user_roles").delete().eq("user_id", input.userId).eq("role", input.role);
  const { error } = await q;
  if (error) return { ok: false, error: error.message };
  await log(s.sb, s.user.id, input.grant ? "role.grant" : "role.revoke", "user_roles", input.userId, { role: input.role });
  revalidatePath("/admin");
  return { ok: true };
}

export async function resolveCaseAction(input: { table: "disputes" | "reports"; id: string; status: "reviewing" | "resolved" | "dismissed"; resolution?: string }): Promise<ActionResult> {
  const s = await requireStaff(); if ("error" in s) return s.error!;
  const patch: Record<string, unknown> = { status: input.status };
  if (input.table === "disputes" && input.status !== "reviewing") Object.assign(patch, { resolution: input.resolution ?? null, resolved_by: s.user.id, resolved_at: new Date().toISOString() });
  const { error } = await s.sb.from(input.table).update(patch).eq("id", input.id);
  if (error) return { ok: false, error: error.message };
  await log(s.sb, s.user.id, `${input.table}.${input.status}`, input.table, input.id, { resolution: input.resolution });
  revalidatePath("/admin");
  return { ok: true };
}

const settingsSchema = z.object({
  allowed_email_domains: z.array(z.string().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/, "Use domains like student.example.edu.pk (no @)")),
  allowlisted_emails: z.array(z.string().email()),
  whatsapp_community_url: z.string().url().or(z.literal("")),
  support_email: z.string().email().or(z.literal("")),
});
export async function saveSettingsAction(input: z.infer<typeof settingsSchema>): Promise<ActionResult> {
  const clean = {
    ...input,
    allowed_email_domains: input.allowed_email_domains.map((d) => d.trim().toLowerCase().replace(/^@/, "")).filter(Boolean),
    allowlisted_emails: input.allowlisted_emails.map((d) => d.trim().toLowerCase()).filter(Boolean),
  };
  const p = settingsSchema.safeParse(clean);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const s = await requireStaff(true); if ("error" in s) return s.error!;
  const { error } = await s.sb.from("platform_settings").update({
    ...p.data, whatsapp_community_url: p.data.whatsapp_community_url || null, support_email: p.data.support_email || null, updated_at: new Date().toISOString(),
  }).eq("id", true);
  if (error) return { ok: false, error: error.message };
  await log(s.sb, s.user.id, "settings.update", "platform_settings", null, p.data);
  return { ok: true, message: "Settings saved." };
}
