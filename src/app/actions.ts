"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { allowedEmailDomains, isSupabaseConfigured } from "@/lib/config";
import { getSupabase, getSessionUser } from "@/lib/supabase/server";
import { estimateRental, overlaps, daysBetween } from "@/lib/rental";
import { weightedScore } from "@/lib/inspection";

export type ActionResult = {
  ok: boolean;
  demo?: boolean;
  id?: string;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
};

const demoOk = (message: string): ActionResult => ({ ok: true, demo: true, id: `demo-${Date.now().toString(36)}`, message });

function fieldErrors(e: z.ZodError): ActionResult {
  const fe: Record<string, string> = {};
  for (const i of e.issues) {
    const friendly = /received undefined|expected (string|number)/i.test(i.message) ? "Please fill this in" : i.message;
    fe[String(i.path[0])] ??= friendly;
  }
  return { ok: false, error: "Please check the highlighted fields.", fieldErrors: fe };
}

async function requireUser() {
  const user = await getSessionUser();
  if (!user) return { error: { ok: false, error: "Please sign in with your NUST account to continue." } as ActionResult };
  return { user };
}

/** Photos are uploaded from the browser straight to storage; the server only accepts paths inside the user's own folder. */
function photoPaths(fd: FormData, name: string, uid: string): string[] {
  try {
    const list = JSON.parse(String(fd.get(`${name}_paths`) ?? "[]"));
    if (!Array.isArray(list)) return [];
    return list.filter((p): p is string => typeof p === "string" && p.startsWith(`${uid}/`) && !p.includes("..")).slice(0, 8);
  } catch {
    return [];
  }
}
const photoCount = (fd: FormData, name = "photos") => Number(fd.get(`${name}_count`) ?? 0);

async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
}

/* =============================================================== AUTH */
const registerSchema = z.object({
  full_name: z.string().trim().min(3, "Enter your full name"),
  email: z.string().trim().toLowerCase().email("Enter a valid e-mail address"),
  registration_number: z.string().trim().min(4, "Enter your registration number"),
  school: z.string().trim().min(2, "Select your school/department"),
  hostel: z.string().trim().optional(),
  contact_number: z.string().trim().regex(/^(\+92|0)3\d{9}$/, "Use a Pakistani mobile number, e.g. 03XXXXXXXXX"),
  password: z.string().min(8, "At least 8 characters").regex(/[0-9]/, "Include a number").regex(/[A-Za-z]/, "Include a letter"),
});

export async function registerAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fieldErrors(parsed.error);
  const d = parsed.data;
  const domain = d.email.split("@")[1];
  if (!isSupabaseConfigured()) {
    const domains = allowedEmailDomains();
    if (domains.length && !domains.includes(domain)) return { ok: false, fieldErrors: { email: `Use your NUST e-mail (${domains.map((x) => "@" + x).join(", ")}).` } };
    return demoOk("Demo mode: your details passed validation, but no account was created because the database is not connected.");
  }
  // The accepted domains live in the database (editable in Admin → Settings) and are enforced again by a DB trigger.
  const sbSettings = (await getSupabase())!;
  const { data: settings, error: settingsError } = await sbSettings.from("platform_settings").select("allowed_email_domains,allowlisted_emails,enforce_email_domains").maybeSingle();
  if (settingsError) {
    console.error("[register] cannot read platform_settings:", settingsError.message);
    return { ok: false, error: "Sign-up is temporarily unavailable (the site can't read its settings). Please contact the administrator." };
  }
  const domains: string[] = settings?.allowed_email_domains ?? [];
  const allowlisted = (settings?.allowlisted_emails ?? []).includes(d.email);
  if (settings?.enforce_email_domains !== false && !allowlisted) {
    if (!domains.length) return { ok: false, error: "Registration is not open yet: the administrator hasn't set the accepted NUST e-mail domains." };
    if (!domains.some((x) => domain === x || domain.endsWith(`.${x}`))) return { ok: false, fieldErrors: { email: `Use your NUST e-mail (ending in ${domains.map((x) => "@" + x).join(", ")}).` } };
  }
  // Only CONFIRMED accounts hold a registration number (profiles are created on e-mail confirmation).
  const { data: taken } = await sbSettings.rpc("registration_number_taken", { reg: d.registration_number });
  if (taken === true) return { ok: false, fieldErrors: { registration_number: "This registration number is already registered. Sign in instead, or contact support if it isn't yours." } };
  const sb = sbSettings;
  const { password, email, ...meta } = d;
  const { error } = await sb.auth.signUp({
    email, password,
    options: { data: meta, emailRedirectTo: `${await siteUrl()}/auth/callback` },
  });
  if (error) {
    const m = error.message.toLowerCase();
    if (m.includes("database error")) return { ok: false, error: "We couldn't create your account. Check that you're using an accepted NUST e-mail, or contact support." };
    if (m.includes("rate limit")) return { ok: false, error: "Too many sign-ups right now. Please try again in a few minutes." };
    if (m.includes("invalid")) return { ok: false, fieldErrors: { email: "This e-mail address doesn't look right — check the spelling (e.g. student.nust.edu.pk)." } };
    if (m.includes("already registered")) return { ok: false, error: "An account with this e-mail already exists. Try signing in." };
    return { ok: false, error: error.message };
  }
  return { ok: true, message: "Check your inbox (and Spam/Junk) for a verification link to activate your account." };
}

export async function loginAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { ok: false, error: "Enter your e-mail and password." };
  if (!isSupabaseConfigured()) return { ok: false, demo: true, error: "Sign-in is unavailable in demo mode — the database is not connected. You can still explore the dashboard preview." };
  const sb = (await getSupabase())!;
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message === "Email not confirmed" ? "Please verify your e-mail first." : "Incorrect e-mail or password." };
  const next = String(fd.get("next") || "/dashboard");
  redirect(next.startsWith("/") ? next : "/dashboard");
}

export async function signOutAction() {
  const sb = await getSupabase();
  if (sb) await sb.auth.signOut();
  redirect("/");
}

/* =============================================================== RENT */
const rentalSchema = z.object({
  itemId: z.string().min(1),
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a start date"),
  end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose an end date"),
  message: z.string().max(600).optional(),
  managed: z.boolean().optional(),
});

export async function requestRentalAction(input: z.infer<typeof rentalSchema>): Promise<ActionResult> {
  const p = rentalSchema.safeParse(input);
  if (!p.success) return fieldErrors(p.error);
  const { itemId, start, end, message, managed } = p.data;
  const today = new Date().toISOString().slice(0, 10);
  if (start < today) return { ok: false, error: "Rental can't start in the past." };
  if (end < start) return { ok: false, error: "End date must be after the start date." };
  if (!isSupabaseConfigured()) return demoOk("Demo mode: request saved in this browser only.");

  const auth = await requireUser(); if (auth.error) return auth.error;
  const sb = (await getSupabase())!;
  const { data: item } = await sb.from("items").select("id,owner_id,rate_day,rate_week,rate_month,security_deposit,managed_rental,status").eq("id", itemId).single();
  if (!item || item.status !== "active") return { ok: false, error: "This item isn't available for rent right now." };
  const { data: booked } = await sb.from("rental_booked_ranges").select("start_date,end_date").eq("item_id", itemId);
  if ((booked ?? []).some((b) => overlaps(start, end, b.start_date, b.end_date))) return { ok: false, error: "Those dates overlap a confirmed booking. Please choose other dates." };
  // price is recomputed on the server – never trusted from the client
  const est = estimateRental({ day: item.rate_day ?? undefined, week: item.rate_week ?? undefined, month: item.rate_month ?? undefined }, daysBetween(start, end));
  const { data, error } = await sb.from("rental_requests").insert({
    item_id: itemId, borrower_id: auth.user.id, start_date: start, end_date: end, estimated_total: est.total,
    deposit: item.security_deposit ?? 0, managed: Boolean(managed || item.managed_rental), message,
  }).select("id").single();
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard");
  return { ok: true, id: data.id, message: "Request sent. The lender will confirm availability." };
}

/* =============================================================== SWAP */
const swapSchema = z.object({
  itemId: z.string().min(1),
  offered_title: z.string().trim().min(3, "What are you offering?"),
  offered_description: z.string().trim().max(800).optional(),
  offered_condition: z.enum(["new", "like_new", "good", "fair", "needs_repair"]),
  cash_difference: z.coerce.number().int().min(-500000).max(500000).default(0),
  message: z.string().trim().max(600).optional(),
});

export async function proposeSwapAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const p = swapSchema.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")));
  if (!p.success) return fieldErrors(p.error);
  if (!isSupabaseConfigured()) return demoOk("Demo mode: proposal saved in this browser only.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  const images = photoPaths(fd, "photos", auth.user.id);
  const sb = (await getSupabase())!;
  const { itemId, ...rest } = p.data;
  const { data, error } = await sb.from("swap_proposals").insert({ swap_item_id: itemId, proposer_id: auth.user.id, offered_images: images, ...rest }).select("id").single();
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard");
  return { ok: true, id: data.id, message: "Proposal sent. You'll be notified when it's reviewed." };
}

/* =============================================================== BUY */
const purchaseSchema = z.object({
  itemId: z.string().min(1),
  offer: z.coerce.number().int().min(0).optional(),
  message: z.string().trim().min(5, "Add a short message for the seller").max(600),
});

export async function purchaseInquiryAction(input: { itemId: string; offer?: number; message: string }): Promise<ActionResult> {
  const p = purchaseSchema.safeParse(input);
  if (!p.success) return fieldErrors(p.error);
  if (!isSupabaseConfigured()) return demoOk("Demo mode: request saved in this browser only.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  const sb = (await getSupabase())!;
  const { data, error } = await sb.from("purchase_inquiries").insert({
    item_id: p.data.itemId, buyer_id: auth.user.id, offer_amount: p.data.offer ?? null, message: p.data.message,
  }).select("id").single();
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard");
  return { ok: true, id: data.id, message: "Sent to the seller. Contact details are shared once they accept." };
}

/* =============================================================== DONATE */
export async function requestDonationAction(input: { itemId: string; reason: string }): Promise<ActionResult> {
  const p = z.object({ itemId: z.string().min(1), reason: z.string().trim().min(10, "Tell the donor briefly why it would help you").max(500) }).safeParse(input);
  if (!p.success) return fieldErrors(p.error);
  if (!isSupabaseConfigured()) return demoOk("Demo mode: request saved in this browser only.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  const sb = (await getSupabase())!;
  const { data, error } = await sb.from("donation_requests").insert({ donation_item_id: p.data.itemId, requester_id: auth.user.id, reason: p.data.reason }).select("id").single();
  if (error) return { ok: false, error: error.code === "23505" ? "You've already requested this item." : error.message };
  return { ok: true, id: data.id, message: "Request sent. The donor chooses a recipient and coordinates collection." };
}

/* =============================================================== STAY */
const staySchema = z.object({
  listingId: z.string().min(1),
  move_in: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a move-in date"),
  duration_months: z.coerce.number().int().min(1).max(48),
  occupants: z.coerce.number().int().min(1).max(4),
  message: z.string().trim().min(10, "Introduce yourself briefly").max(800),
});
export async function stayInquiryAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const p = staySchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return fieldErrors(p.error);
  if (!isSupabaseConfigured()) return demoOk("Demo mode: inquiry saved in this browser only.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  const sb = (await getSupabase())!;
  const { listingId, ...rest } = p.data;
  const { data, error } = await sb.from("accommodation_inquiries").insert({ listing_id: listingId, student_id: auth.user.id, ...rest }).select("id").single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, id: data.id, message: "Inquiry sent to the provider. Replies appear in your dashboard." };
}

/* =============================================================== CARE */
const bookingSchema = z.object({
  serviceId: z.string().min(1),
  item_description: z.string().trim().min(3, "Which item needs cleaning?"),
  preferred_at: z.string().min(10, "Choose a preferred date and time"),
  requirements: z.string().trim().max(800).optional(),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});
export async function bookCleaningAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const p = bookingSchema.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")));
  if (!p.success) return fieldErrors(p.error);
  if (new Date(p.data.preferred_at) < new Date()) return { ok: false, fieldErrors: { preferred_at: "Choose a time in the future" } };
  if (!isSupabaseConfigured()) return demoOk("Demo mode: booking saved in this browser only.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  const sb = (await getSupabase())!;
  const { data: svc } = await sb.from("cleaning_services").select("base_price,status").eq("id", p.data.serviceId).single();
  if (!svc || svc.status !== "active") return { ok: false, error: "This service is not currently available." };
  {
    const images = photoPaths(fd, "photos", auth.user.id);
    const { data, error } = await sb.from("cleaning_bookings").insert({
      service_id: p.data.serviceId, student_id: auth.user.id, item_description: `${p.data.quantity} × ${p.data.item_description}`,
      item_images: images, preferred_at: p.data.preferred_at, requirements: p.data.requirements, estimated_price: svc.base_price * p.data.quantity,
    }).select("id").single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, id: data.id, message: "Booking requested. The provider will confirm your slot." };
  }
}

/* =============================================================== LISTINGS */
const listingSchema = z.object({
  edit_id: z.string().optional(),
  type: z.enum(["sale", "rent", "swap", "donation"]),
  title: z.string().trim().min(3, "Add a clear title").max(120),
  category: z.string().min(2, "Choose a category"),
  description: z.string().trim().min(20, "Describe the item in at least 20 characters"),
  condition: z.enum(["new", "like_new", "good", "fair", "needs_repair"]),
  pickup_location: z.string().trim().min(2, "Where can it be collected?"),
  price: z.coerce.number().int().min(0).optional(),
  original_price: z.coerce.number().int().min(0).optional(),
  negotiable: z.string().optional(),
  purchase_date: z.string().optional(),
  rate_day: z.coerce.number().int().min(0).optional(),
  rate_week: z.coerce.number().int().min(0).optional(),
  rate_month: z.coerce.number().int().min(0).optional(),
  security_deposit: z.coerce.number().int().min(0).optional(),
  rental_instructions: z.string().optional(),
  managed_rental: z.string().optional(),
  wanted_items: z.string().optional(),
  open_to_offers: z.string().optional(),
  estimated_value: z.coerce.number().int().min(0).optional(),
  availability: z.string().optional(),
}).superRefine((d, ctx) => {
  if (d.type === "sale" && !d.price) ctx.addIssue({ code: "custom", path: ["price"], message: "Set an asking price" });
  if (d.type === "rent" && !d.rate_day && !d.rate_week && !d.rate_month) ctx.addIssue({ code: "custom", path: ["rate_day"], message: "Set at least one rental rate" });
  if (d.type === "swap" && !d.wanted_items && !d.open_to_offers) ctx.addIssue({ code: "custom", path: ["wanted_items"], message: "Say what you'd like in return, or accept any offers" });
});

export async function createListingAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string" && v !== ""));
  const p = listingSchema.safeParse(raw);
  if (!p.success) return fieldErrors(p.error);
  const editing = String(fd.get("edit_id") ?? "");
  if (!editing && photoCount(fd) < 1) return { ok: false, fieldErrors: { photos: "Add at least one photo" } };
  if (!isSupabaseConfigured()) return demoOk("Demo mode: listing validated and saved in this browser only. With the database connected it would go to admin review.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  const d = p.data;
  const sb = (await getSupabase())!;
  const paths = photoPaths(fd, "photos", auth.user.id);
  if (!editing && !paths.length) return { ok: false, fieldErrors: { photos: "Photo upload didn't complete — please try again." } };
  const row = {
    title: d.title, description: d.description, category: d.category, condition: d.condition, pickup_location: d.pickup_location,
    price: d.type === "sale" ? d.price : d.type === "donation" ? 0 : null,
    original_price: d.original_price ?? null, negotiable: d.negotiable === "on", purchase_date: d.purchase_date || null,
    rate_day: d.rate_day ?? null, rate_week: d.rate_week ?? null, rate_month: d.rate_month ?? null,
    security_deposit: d.security_deposit ?? null, rental_instructions: d.rental_instructions ?? null, managed_rental: d.managed_rental === "on",
  };

  let itemId = editing;
  if (editing) {
    // Owners can only edit their own ads (RLS). Edited ads go back to admin review (DB trigger).
    const { data: upd, error } = await sb.from("items").update({ ...row, status: "pending_review" }).eq("id", editing).eq("owner_id", auth.user.id).select("id").maybeSingle();
    if (error) return { ok: false, error: error.message };
    if (!upd) return { ok: false, error: "You can only edit your own ads." };
    if (paths.length) {
      await sb.from("item_images").delete().eq("item_id", editing);
      await sb.from("item_images").insert(paths.map((storage_path, position) => ({ item_id: editing, storage_path, position })));
    }
  } else {
    const { data: item, error } = await sb.from("items").insert({ owner_id: auth.user.id, listing_type: d.type, ...row }).select("id").single();
    if (error) return { ok: false, error: error.message };
    itemId = item.id;
    await sb.from("item_images").insert(paths.map((storage_path, position) => ({ item_id: itemId, storage_path, position })));
  }
  const wanted = (d.wanted_items ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  if (d.type === "swap") await sb.from("swap_listings").upsert({ item_id: itemId, wanted_items: wanted, open_to_offers: d.open_to_offers === "on", estimated_value: d.estimated_value ?? null });
  if (d.type === "donation") await sb.from("donations").upsert({ item_id: itemId, availability: d.availability ?? null });
  revalidatePath("/dashboard");
  return { ok: true, id: itemId, message: editing ? "Changes saved. Your ad is back with the admin for a quick re-check." : "Listing submitted for review. It goes live once approved." };
}

/* =============================================================== PROVIDERS */
const stayListingSchema = z.object({
  name: z.string().trim().min(3, "Name the property"),
  description: z.string().trim().min(30, "Describe the rooms in at least 30 characters"),
  gender: z.enum(["boys", "girls", "mixed"]),
  room_type: z.enum(["single", "shared", "private", "paying_guest"]),
  term: z.enum(["short", "long", "both"]),
  address: z.string().trim().min(5, "Enter the address"),
  area: z.string().trim().min(2, "Enter the sector/area, e.g. H-13"),
  distance_km: z.coerce.number().min(0).max(50),
  monthly_rent: z.coerce.number().int().min(1, "Enter the monthly rent"),
  security_deposit: z.coerce.number().int().min(0).default(0),
  capacity: z.coerce.number().int().min(1).max(10),
  rooms_available: z.coerce.number().int().min(0).max(500),
  available_from: z.string().optional(),
  security_notes: z.string().trim().max(500).optional(),
  rules: z.string().optional(),
});
export async function createStayAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string" && v !== ""));
  const p = stayListingSchema.safeParse(raw);
  if (!p.success) return fieldErrors(p.error);
  if (photoCount(fd) < 1) return { ok: false, fieldErrors: { photos: "Add at least one photo of the room" } };
  if (!isSupabaseConfigured()) return demoOk("Demo mode: property validated but not saved.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  if (!auth.user.roles.includes("accommodation_provider")) return { ok: false, error: "Only approved accommodation providers can list properties. Apply via Help & support." };
  const { rules, ...d } = p.data;
  const yes = (k: string) => fd.get(k) === "on";
  const sb = (await getSupabase())!;
  const { data, error } = await sb.from("accommodation_listings").insert({
    ...d, provider_id: auth.user.id, available_from: d.available_from || null,
    rules: (rules ?? "").split("\n").map((r) => r.trim()).filter(Boolean), images: photoPaths(fd, "photos", auth.user.id),
    furnished: yes("furnished"), attached_bath: yes("attached_bath"), air_conditioned: yes("air_conditioned"), wifi: yes("wifi"),
    laundry: yes("laundry"), mess: yes("mess"), power_backup: yes("power_backup"),
  }).select("id").single();
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard");
  return { ok: true, id: data.id, message: "Property submitted. It goes live after admin approval; a team visit adds the Verified badge." };
}

const serviceSchema = z.object({
  name: z.string().trim().min(3, "Name the service"),
  category: z.string().min(2, "Choose a category"),
  description: z.string().trim().min(20, "Describe what's included"),
  base_price: z.coerce.number().int().min(0, "Enter a price"),
  duration_label: z.string().trim().min(2, "e.g. 48 hours"),
  service_location: z.string().trim().min(2, "Where is the service done?"),
  availability: z.string().trim().optional(),
});
export async function createServiceAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string" && v !== ""));
  const p = serviceSchema.safeParse(raw);
  if (!p.success) return fieldErrors(p.error);
  if (!isSupabaseConfigured()) return demoOk("Demo mode: service validated but not saved.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  if (!auth.user.roles.includes("cleaning_provider")) return { ok: false, error: "Only approved cleaning providers can add services. Apply via Help & support." };
  const sb = (await getSupabase())!;
  const before = photoPaths(fd, "before", auth.user.id)[0] ?? null;
  const after = photoPaths(fd, "after", auth.user.id)[0] ?? null;
  const { data, error } = await sb.from("cleaning_services").insert({
    ...p.data, provider_id: auth.user.id, images: photoPaths(fd, "photos", auth.user.id), before_image: before, after_image: after,
    requires_specialist: fd.get("requires_specialist") === "on" || p.data.category === "Electronics cleaning",
  }).select("id").single();
  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard");
  return { ok: true, id: data.id, message: "Service submitted for admin approval." };
}

export async function updateRoomsAction(input: { id: string; rooms: number }): Promise<ActionResult> {
  if (!Number.isInteger(input.rooms) || input.rooms < 0 || input.rooms > 500) return { ok: false, error: "Enter a valid number of rooms." };
  if (!isSupabaseConfigured()) return demoOk("Demo mode: availability shown in this browser only.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  const sb = (await getSupabase())!;
  const { error } = await sb.from("accommodation_listings").update({ rooms_available: input.rooms }).eq("id", input.id).eq("provider_id", auth.user.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/stay", "layout");
  return { ok: true, message: "Room availability updated." };
}

/* =============================================================== ACCOUNT */
export async function forgotPasswordAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!z.string().email().safeParse(email).success) return { ok: false, fieldErrors: { email: "Enter your e-mail address" } };
  if (!isSupabaseConfigured()) return { ok: false, demo: true, error: "Password reset isn't available in demo mode." };
  const sb = (await getSupabase())!;
  await sb.auth.resetPasswordForEmail(email, { redirectTo: `${await siteUrl()}/auth/callback?next=/reset-password` });
  // Same answer whether or not the account exists (prevents e-mail probing).
  return { ok: true, message: "If an account exists for that e-mail, a reset link is on its way. Check your inbox and spam folder." };
}

export async function resetPasswordAction(_: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const password = String(fd.get("password") ?? "");
  if (password.length < 8 || !/[0-9]/.test(password) || !/[A-Za-z]/.test(password)) return { ok: false, fieldErrors: { password: "At least 8 characters, with a letter and a number" } };
  if (password !== String(fd.get("confirm") ?? "")) return { ok: false, fieldErrors: { confirm: "Passwords don't match" } };
  if (!isSupabaseConfigured()) return { ok: false, demo: true, error: "Not available in demo mode." };
  const sb = (await getSupabase())!;
  const { error } = await sb.auth.updateUser({ password });
  if (error) return { ok: false, error: error.message.includes("session") ? "This reset link has expired. Request a new one." : error.message };
  redirect("/dashboard");
}

export async function markNotificationsReadAction(): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: true, demo: true };
  const auth = await requireUser(); if (auth.error) return auth.error;
  const sb = (await getSupabase())!;
  await sb.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", auth.user.id).is("read_at", null);
  return { ok: true };
}

/* =============================================================== FAVOURITES */
export async function toggleFavouriteAction(input: { module: string; id: string; on: boolean }): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return { ok: true, demo: true };
  const user = await getSessionUser();
  if (!user) return { ok: true, message: "Saved on this device. Sign in to sync your wishlist." };
  const sb = (await getSupabase())!;
  const col = input.module === "stay" ? "accommodation_id" : input.module === "care" ? "cleaning_service_id" : "item_id";
  if (input.on) await sb.from("favourites").insert({ user_id: user.id, [col]: input.id });
  else await sb.from("favourites").delete().eq("user_id", user.id).eq(col, input.id);
  return { ok: true };
}

/* =============================================================== REQUEST STATUS */
const TABLES = {
  rental: "rental_requests", swap: "swap_proposals", purchase: "purchase_inquiries",
  donation: "donation_requests", stay: "accommodation_inquiries", care: "cleaning_bookings",
} as const;
export async function updateRequestStatusAction(input: { kind: keyof typeof TABLES; id: string; status: string }): Promise<ActionResult> {
  const allowed = ["accepted", "rejected", "cancelled", "confirmed", "in_progress", "completed", "disputed"];
  if (!allowed.includes(input.status) || !(input.kind in TABLES)) return { ok: false, error: "Invalid status." };
  if (!isSupabaseConfigured()) return demoOk("Demo mode: status changed in this browser only.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  const sb = (await getSupabase())!;
  // RLS restricts updates to the parties of the request (or staff).
  const { error } = await sb.from(TABLES[input.kind]).update({ status: input.status }).eq("id", input.id);
  if (error) return { ok: false, error: error.code === "23P01" ? "Those dates now overlap a confirmed booking." : error.message };
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function openDisputeAction(input: { contextType: string; contextId: string; description: string }): Promise<ActionResult> {
  if (input.description.trim().length < 20) return { ok: false, fieldErrors: { description: "Describe the issue in at least 20 characters" } };
  if (!isSupabaseConfigured()) return demoOk("Demo mode: dispute recorded in this browser only.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  const sb = (await getSupabase())!;
  const { error } = await sb.from("disputes").insert({ opened_by: auth.user.id, context_type: input.contextType, context_id: input.contextId, description: input.description });
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: "Dispute opened. The NUSTStore team will review it." };
}

/* =============================================================== ADMIN */
const inspectionSchema = z.object({
  subjectType: z.enum(["item", "accommodation", "cleaning_service"]),
  subjectId: z.string().min(1),
  templateKey: z.string().min(1),
  inspection_team: z.string().trim().min(2),
  notes: z.string().trim().min(10, "Add inspection notes"),
  scores: z.array(z.object({ key: z.string(), weight: z.number(), score: z.number().int().min(1).max(5) })).min(1),
  approve: z.boolean(),
});
export async function saveInspectionAction(input: z.infer<typeof inspectionSchema>): Promise<ActionResult> {
  const p = inspectionSchema.safeParse(input);
  if (!p.success) return fieldErrors(p.error);
  const score = weightedScore(p.data.scores);
  if (!isSupabaseConfigured()) return demoOk(`Demo mode: report calculated (${score.toFixed(2)} / 5) but not stored.`);
  const user = await getSessionUser();
  if (!user || !user.roles.some((r) => ["inspector", "admin", "super_admin"].includes(r))) return { ok: false, error: "Only inspectors and admins can record inspections." };
  const sb = (await getSupabase())!;
  const { data: tpl } = await sb.from("inspection_templates").select("id,inspection_criteria(id,key)").eq("key", p.data.templateKey).single();
  if (!tpl) return { ok: false, error: "Unknown template." };
  const subjectCol = p.data.subjectType === "item" ? "item_id" : p.data.subjectType === "accommodation" ? "accommodation_id" : "cleaning_service_id";
  const isStaff = user.roles.some((r) => r === "admin" || r === "super_admin");
  const { data: rep, error } = await sb.from("inspection_reports").insert({
    template_id: tpl.id, [subjectCol]: p.data.subjectId, inspector_id: user.id, inspection_team: p.data.inspection_team, notes: p.data.notes,
    status: p.data.approve && isStaff ? "approved" : "submitted", approved_by: p.data.approve && isStaff ? user.id : null,
    approved_at: p.data.approve && isStaff ? new Date().toISOString() : null,
  }).select("id").single();
  if (error) return { ok: false, error: error.message };
  const crit = new Map(tpl.inspection_criteria.map((c: { id: string; key: string }) => [c.key, c.id]));
  await sb.from("inspection_scores").insert(p.data.scores.map((s) => ({ report_id: rep.id, criterion_id: crit.get(s.key), score: s.score })));
  await sb.from("activity_logs").insert({ actor_id: user.id, action: "inspection.created", entity_type: p.data.subjectType, entity_id: p.data.subjectId, details: { score } });
  return { ok: true, id: rep.id, message: `Inspection saved (${score.toFixed(2)} / 5).` };
}

export async function saveWeightsAction(input: { templateKey: string; weights: Record<string, number> }): Promise<ActionResult> {
  const total = Object.values(input.weights).reduce((a, b) => a + b, 0);
  if (Math.round(total) !== 100) return { ok: false, error: `Weights must add up to 100% (currently ${total}%).` };
  if (!isSupabaseConfigured()) return demoOk("Demo mode: weights validated but not stored.");
  const user = await getSessionUser();
  if (!user || !user.roles.some((r) => r === "admin" || r === "super_admin")) return { ok: false, error: "Admins only." };
  const sb = (await getSupabase())!;
  const { data: tpl } = await sb.from("inspection_templates").select("id").eq("key", input.templateKey).single();
  if (!tpl) return { ok: false, error: "Unknown template." };
  for (const [key, weight] of Object.entries(input.weights)) {
    await sb.from("inspection_criteria").update({ weight }).eq("template_id", tpl.id).eq("key", key);
  }
  await sb.from("activity_logs").insert({ actor_id: user.id, action: "inspection.weights_updated", entity_type: "inspection_template", entity_id: tpl.id, details: input.weights });
  return { ok: true, message: "Weights updated." };
}

/* =============================================================== SELLER: MY ADS */
export async function setMyListingStatusAction(input: { id: string; status: "paused" | "active" | "completed" | "archived" | "delete" }): Promise<ActionResult> {
  if (!isSupabaseConfigured()) return demoOk("Demo mode: change shown in this browser only.");
  const auth = await requireUser(); if (auth.error) return auth.error;
  const sb = (await getSupabase())!;
  // RLS limits this to the owner's own items; a DB trigger stops owners approving their own ads.
  const q = input.status === "delete"
    ? sb.from("items").delete().eq("id", input.id).eq("owner_id", auth.user.id)
    : sb.from("items").update({ status: input.status }).eq("id", input.id).eq("owner_id", auth.user.id);
  const { error } = await q;
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true, message: { paused: "Ad paused — hidden from buyers.", active: "Ad is live again.", completed: "Marked as sold. Congratulations!", archived: "Ad archived.", delete: "Ad deleted." }[input.status] };
}
