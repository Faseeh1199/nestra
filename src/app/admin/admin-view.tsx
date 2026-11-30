"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  ShieldCheck, Users, ClipboardList, Settings2, Activity, AlertTriangle, CheckCircle2, LayoutList, BadgeCheck, Ban, ExternalLink, Search, HelpCircle,
} from "lucide-react";
import { TEMPLATES, weightedScore, scoreLabel, type TemplateDef } from "@/lib/inspection";
import { saveInspectionAction, saveWeightsAction, type ActionResult } from "@/app/actions";
import {
  moderateListingAction, deleteListingAction, verifyStayAction, qualifySpecialistAction, setStudentVerifiedAction,
  suspendUserAction, setRoleAction, resolveCaseAction, saveSettingsAction,
} from "./actions";
import type { Module, TemplateKey } from "@/lib/types";
import { MODULES } from "@/lib/modules";
import { Photo } from "@/components/photo";
import { cn, formatPKR, timeAgo } from "@/lib/utils";

export interface AdminListing {
  id: string; kind: "item" | "stay" | "service"; type: string; title: string; description: string; category: string; price: number | null;
  image?: string; owner: string; ownerEmail: string; status: string; createdAt: string; href: string; verifiedAt?: string | null; specialist?: boolean;
}
export interface AdminUser { id: string; name: string; email: string; school: string; registration: string; verified: boolean; suspended: boolean; roles: string[]; createdAt: string }
export interface AdminCase { id: string; table: "disputes" | "reports"; title: string; body: string; status: string; by: string; byEmail: string; createdAt: string; resolution?: string | null }
export interface AdminSettings { allowed_email_domains: string[]; allowlisted_emails: string[]; whatsapp_community_url: string; support_email: string }

export interface AdminData {
  stats: { students: number | null; activeListings: number; pendingApprovals: number | null; rentals: number | null; swaps: number | null; sales: number | null; donations: number; accommodation: number; cleaning: number | null; completed: number };
  subjects: { id: string; title: string; module: Module; inspected: boolean; score: number | null }[];
  pending: AdminListing[];
  listings: AdminListing[];
  users: AdminUser[];
  cases: AdminCase[];
  log: { id: string; action: string; entity: string; at: string }[];
  settings: AdminSettings;
  me: { id: string; superAdmin: boolean; inspectorOnly?: boolean };
}

const TABS = [
  { k: "overview", l: "Overview", I: Activity },
  { k: "approvals", l: "Approvals", I: ClipboardList },
  { k: "listings", l: "All listings", I: LayoutList },
  { k: "users", l: "Users", I: Users },
  { k: "inspections", l: "Inspections", I: ShieldCheck },
  { k: "cases", l: "Reports & disputes", I: AlertTriangle },
  { k: "settings", l: "Settings", I: Settings2 },
  { k: "help", l: "How to use", I: HelpCircle },
];

const templateFor = (m: Module): TemplateKey => (m === "stay" ? "accommodation" : m === "care" ? "cleaning_service" : "item_general");

const STATUS_STYLE: Record<string, string> = {
  pending_review: "bg-beige text-charcoal", active: "bg-forest text-ivory", rejected: "bg-clay/10 text-clay", archived: "bg-line text-stone",
  paused: "bg-line text-stone", completed: "bg-sage-soft text-forest", open: "bg-beige", reviewing: "bg-sage-soft text-forest", resolved: "bg-forest text-ivory", dismissed: "bg-line text-stone",
};
const Pill = ({ s }: { s: string }) => <span className={cn("inline-block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]", STATUS_STYLE[s] ?? "bg-line")}>{s.replace("_", " ")}</span>;

/** Runs a server action, shows its message, and refreshes data on success. */
function useRunner(demo: boolean) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>, after?: () => void) => start(async () => {
    const r = await fn();
    setMsg({ ok: r.ok, text: r.ok ? (r.message ?? "Done.") : (r.error ?? "Something went wrong.") });
    if (r.ok) { after?.(); if (!demo) location.reload(); }
  });
  return { msg, pending, run };
}
const Flash = ({ msg }: { msg: { ok: boolean; text: string } | null }) =>
  msg ? <p role="status" className={cn("mb-4 p-3 text-sm", msg.ok ? "bg-sage-mist text-forest" : "bg-clay/10 text-clay")}>{msg.text}</p> : null;

export function AdminView({ demo, data }: { demo: boolean; data: AdminData }) {
  const [tab, setTab] = useState("overview");
  const [templates, setTemplates] = useState<Record<TemplateKey, TemplateDef>>(TEMPLATES);
  const s = data.stats;
  const tiles: [string, number | null, string?][] = [
    ["Waiting for approval", s.pendingApprovals, "approvals"], ["Registered students", s.students, "users"], ["Live listings", s.activeListings, "listings"],
    ["Rental requests", s.rentals], ["Swap requests", s.swaps], ["Sales inquiries", s.sales],
    ["Donations", s.donations], ["Accommodation", s.accommodation], ["Cleaning bookings", s.cleaning], ["Completed deals", s.completed],
  ];
  const openCases = data.cases.filter((c) => c.status === "open" || c.status === "reviewing").length;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
      {demo && (
        <div className="mb-8 border border-brass/40 bg-beige/50 p-4 text-sm">
          <strong>Admin preview (demo mode).</strong> Try the buttons to see how everything works — nothing is saved. Once the database is connected, only accounts with the admin role can open this page.
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow text-brass">Control centre</p><h1 className="display mt-1 text-5xl">NUSTStore admin</h1></div>
        {(s.pendingApprovals ?? 0) > 0 && <button onClick={() => setTab("approvals")} className="bg-brass px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-white">{s.pendingApprovals} ads waiting for approval →</button>}
      </div>

      <div className="no-scrollbar mt-8 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.filter((t) => !data.me.inspectorOnly || t.k === "inspections" || t.k === "help").map(({ k, l, I }) => (
          <button key={k} onClick={() => setTab(k)} className={cn("flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-[13px]", tab === k ? "border-forest font-semibold text-forest" : "border-transparent text-stone hover:text-charcoal")}>
            <I className="h-4 w-4" strokeWidth={1.6} />{l}
            {k === "approvals" && (s.pendingApprovals ?? 0) > 0 && <span className="rounded-full bg-brass px-1.5 text-[10px] text-white">{s.pendingApprovals}</span>}
            {k === "cases" && openCases > 0 && <span className="rounded-full bg-clay px-1.5 text-[10px] text-white">{openCases}</span>}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === "overview" && (
          <div className="space-y-10">
            <div className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
              {tiles.map(([l, n, go]) => (
                <button key={l} disabled={!go} onClick={() => go && setTab(go)} className={cn("bg-white p-5 text-left", go && "hover:bg-sage-mist")}>
                  <p className="display text-4xl text-forest">{n ?? "—"}</p><p className="mt-1 text-xs text-stone">{l}</p>
                </button>
              ))}
            </div>
            <div className="grid gap-8 lg:grid-cols-2">
              <div>
                <h2 className="display mb-3 text-2xl">Inspection coverage</h2>
                <div className="border border-line bg-white p-5">
                  {(["stay", "rent", "swap", "sale", "donate", "care"] as Module[]).map((m) => {
                    const all = data.subjects.filter((x) => x.module === m); const done = all.filter((x) => x.inspected).length;
                    return (
                      <div key={m} className="mb-3 last:mb-0">
                        <div className="flex justify-between text-sm"><span>{MODULES[m].label}</span><span className="tabular-nums text-stone">{done}/{all.length}</span></div>
                        <div className="mt-1 h-1.5 bg-sage-mist"><div className="h-full bg-forest" style={{ width: `${all.length ? (done / all.length) * 100 : 0}%` }} /></div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div>
                <h2 className="display mb-3 text-2xl">Recent admin activity</h2>
                <ul className="divide-y divide-line border border-line bg-white text-sm">
                  {data.log.length ? data.log.map((l) => <li key={l.id} className="flex justify-between gap-4 p-3"><span><code className="text-xs">{l.action}</code> · {l.entity}</span><span className="shrink-0 text-stone">{timeAgo(l.at)}</span></li>)
                    : <li className="p-4 text-stone">Every approval, rejection, suspension and settings change is recorded here.</li>}
                </ul>
              </div>
            </div>
          </div>
        )}
        {tab === "approvals" && <Approvals items={data.pending} demo={demo} />}
        {tab === "listings" && <AllListings items={data.listings} demo={demo} />}
        {tab === "users" && <UsersTab users={data.users} demo={demo} me={data.me} />}
        {tab === "inspections" && <InspectionBuilder subjects={data.subjects} templates={templates} demo={demo} />}
        {tab === "cases" && <Cases cases={data.cases} demo={demo} />}
        {tab === "settings" && (
          <div className="space-y-14">
            <SettingsForm initial={data.settings} demo={demo} canEdit={data.me.superAdmin} />
            <WeightsEditor templates={templates} setTemplates={setTemplates} demo={demo} />
          </div>
        )}
        {tab === "help" && <Help />}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- approvals */
function Approvals({ items, demo }: { items: AdminListing[]; demo: boolean }) {
  const [done, setDone] = useState<Record<string, string>>({});
  const [reasonFor, setReasonFor] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const { msg, pending, run } = useRunner(demo);
  const queue = items.filter((i) => !done[i.id]);
  return (
    <div>
      <p className="mb-6 max-w-3xl text-sm text-stone">Every new ad waits here before anyone else can see it. Check the photos, price and description. <strong>Approve</strong> puts it live. <strong>Reject</strong> sends the seller your reason so they can fix and resubmit.</p>
      <Flash msg={msg} />
      {queue.length === 0 ? (
        <div className="flex items-center gap-3 border border-dashed border-line bg-white p-8 text-sm text-stone"><CheckCircle2 className="h-5 w-5 text-forest" />All caught up — no ads waiting.</div>
      ) : (
        <ul className="space-y-4">
          {queue.map((l) => (
            <li key={l.id} className="grid gap-4 border border-line bg-white p-4 sm:grid-cols-[140px_1fr]">
              <Photo src={l.image} alt={l.title} className="aspect-square w-full sm:w-[140px]" />
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.12em] text-stone">{l.type} · {l.category} · {timeAgo(l.createdAt)}</p>
                <p className="mt-1 text-lg font-medium">{l.title}</p>
                <p className="text-sm font-semibold text-forest">{l.price != null ? formatPKR(l.price) : "No price"}</p>
                <p className="mt-2 line-clamp-3 text-sm text-charcoal/80">{l.description}</p>
                <p className="mt-2 text-xs text-stone">By {l.owner || "—"} {l.ownerEmail && `· ${l.ownerEmail}`}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.1em]">
                  <button disabled={pending} onClick={() => run(() => moderateListingAction({ kind: l.kind, id: l.id, decision: "approve" }), () => setDone({ ...done, [l.id]: "approved" }))} className="bg-forest px-4 py-2 text-ivory">Approve</button>
                  <button disabled={pending} onClick={() => { setReasonFor(reasonFor === l.id ? null : l.id); setReason(""); }} className="border border-clay px-4 py-2 text-clay">Reject…</button>
                  <button disabled={pending} onClick={() => confirm("Delete this ad permanently?") && run(() => deleteListingAction({ kind: l.kind, id: l.id }), () => setDone({ ...done, [l.id]: "deleted" }))} className="px-4 py-2 text-stone">Delete (spam)</button>
                </div>
                {reasonFor === l.id && (
                  <div className="mt-3 space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {["Photos are unclear — please add real photos of the item", "Price looks incorrect", "Prohibited item", "Description is too short", "Wrong category"].map((r) => (
                        <button key={r} type="button" onClick={() => setReason(r)} className="border border-line px-2 py-1 text-xs hover:border-forest">{r}</button>
                      ))}
                    </div>
                    <textarea className="field" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason shown to the seller" />
                    <button disabled={pending} onClick={() => run(() => moderateListingAction({ kind: l.kind, id: l.id, decision: "reject", reason }), () => { setDone({ ...done, [l.id]: "rejected" }); setReasonFor(null); })} className="bg-clay px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-white">Send rejection</button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- all listings */
function AllListings({ items, demo }: { items: AdminListing[]; demo: boolean }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [over, setOver] = useState<Record<string, string>>({});
  const { msg, pending, run } = useRunner(demo);
  const rows = useMemo(() => items
    .map((i) => ({ ...i, status: over[i.id] ?? i.status }))
    .filter((i) => i.status !== "deleted")
    .filter((i) => (!status || i.status === status) && (!q || `${i.title} ${i.owner} ${i.ownerEmail} ${i.category}`.toLowerCase().includes(q.toLowerCase()))), [items, q, status, over]);
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="flex flex-1 items-center gap-2 border border-line bg-white px-3"><Search className="h-4 w-4 text-stone" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, seller, e-mail" className="w-full py-2.5 text-sm outline-none" /></label>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="border border-line bg-white px-3 text-sm">
          <option value="">All statuses</option>{["pending_review", "active", "paused", "rejected", "archived", "completed"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
      </div>
      <Flash msg={msg} />
      <p className="mb-2 text-xs text-stone">{rows.length} listings</p>
      <div className="overflow-x-auto border border-line bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-sage-mist text-left text-[11px] uppercase tracking-[0.12em] text-stone"><tr><th className="p-3">Listing</th><th className="p-3">Seller</th><th className="p-3">Price</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} className="border-t border-line align-top">
                <td className="p-3"><p className="font-medium">{l.title}</p><p className="text-xs text-stone">{l.type} · {timeAgo(l.createdAt)}</p></td>
                <td className="p-3"><p>{l.owner}</p><p className="text-xs text-stone">{l.ownerEmail}</p></td>
                <td className="p-3">{l.price != null ? formatPKR(l.price) : "—"}</td>
                <td className="p-3"><Pill s={l.status} />
                  {l.kind === "stay" && <p className="mt-1 text-xs">{l.verifiedAt ? <span className="text-forest">✓ visited</span> : <span className="text-stone">not visited</span>}</p>}
                  {l.specialist !== undefined && <p className="mt-1 text-xs">{l.specialist ? <span className="text-forest">✓ specialist confirmed</span> : <span className="text-clay">specialist not confirmed</span>}</p>}
                </td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em]">
                    {l.status === "active" && <a href={l.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 border border-line px-2 py-1">View <ExternalLink className="h-3 w-3" /></a>}
                    {l.status !== "active" && <button disabled={pending} onClick={() => run(() => moderateListingAction({ kind: l.kind, id: l.id, decision: l.status === "pending_review" ? "approve" : "restore" }), () => setOver({ ...over, [l.id]: "active" }))} className="bg-forest px-2 py-1 text-ivory">{l.status === "pending_review" ? "Approve" : "Make live"}</button>}
                    {l.status === "active" && <button disabled={pending} onClick={() => run(() => moderateListingAction({ kind: l.kind, id: l.id, decision: "hide" }), () => setOver({ ...over, [l.id]: "archived" }))} className="border border-line px-2 py-1">Hide</button>}
                    {l.kind === "stay" && <button disabled={pending} onClick={() => run(() => verifyStayAction({ id: l.id, verified: !l.verifiedAt }))} className="border border-forest px-2 py-1 text-forest">{l.verifiedAt ? "Remove visit" : "Mark visited"}</button>}
                    {l.specialist !== undefined && <button disabled={pending} onClick={() => run(() => qualifySpecialistAction({ id: l.id, qualified: !l.specialist }))} className="border border-forest px-2 py-1 text-forest">{l.specialist ? "Unconfirm specialist" : "Confirm specialist"}</button>}
                    <button disabled={pending} onClick={() => confirm(`Delete “${l.title}” permanently?`) && run(() => deleteListingAction({ kind: l.kind, id: l.id }), () => setOver({ ...over, [l.id]: "deleted" }))} className="px-2 py-1 text-clay">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- users */
const ROLE_LABEL: Record<string, string> = {
  student: "Student", seller: "Seller", accommodation_provider: "Accommodation provider", cleaning_provider: "Cleaning provider", inspector: "Inspector", admin: "Admin", super_admin: "Super admin",
};
function UsersTab({ users, demo, me }: { users: AdminUser[]; demo: boolean; me: AdminData["me"] }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [local, setLocal] = useState<Record<string, Partial<AdminUser>>>({});
  const { msg, pending, run } = useRunner(demo);
  const rows = users.map((u) => ({ ...u, ...local[u.id] })).filter((u) => !q || `${u.name} ${u.email} ${u.registration} ${u.school}`.toLowerCase().includes(q.toLowerCase()));
  const patch = (id: string, p: Partial<AdminUser>) => setLocal({ ...local, [id]: { ...local[id], ...p } });
  return (
    <div>
      <p className="mb-4 max-w-3xl text-sm text-stone"><strong>Verify</strong> a student after checking their registration number (adds the “Verified student” badge). <strong>Suspend</strong> blocks someone from posting or requesting and hides their ads. <strong>Roles</strong> let people list accommodation, offer cleaning, inspect items or help you run the site.</p>
      <label className="mb-4 flex items-center gap-2 border border-line bg-white px-3"><Search className="h-4 w-4 text-stone" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, e-mail, registration number" className="w-full py-2.5 text-sm outline-none" /></label>
      <Flash msg={msg} />
      <ul className="divide-y divide-line border border-line bg-white">
        {rows.map((u) => (
          <li key={u.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">{u.name || "—"} {u.verified && <BadgeCheck className="inline h-4 w-4 text-forest" />} {u.suspended && <span className="ml-1 bg-clay px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">Suspended</span>}</p>
                <p className="text-xs text-stone">{u.email} {u.registration && `· Reg ${u.registration}`} {u.school && `· ${u.school}`} · joined {timeAgo(u.createdAt)}</p>
                <p className="mt-1 text-xs">{u.roles.map((r) => ROLE_LABEL[r] ?? r).join(" · ")}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em]">
                <button disabled={pending} onClick={() => run(() => setStudentVerifiedAction({ userId: u.id, verified: !u.verified }), () => patch(u.id, { verified: !u.verified }))} className={cn("px-2.5 py-1.5", u.verified ? "border border-line" : "bg-forest text-ivory")}>{u.verified ? "Unverify" : "Verify student"}</button>
                {u.id !== me.id && <button disabled={pending} onClick={() => { const reason = u.suspended ? undefined : prompt("Reason for suspension (shown in the log):") ?? undefined; if (!u.suspended && reason === undefined) return; run(() => suspendUserAction({ userId: u.id, suspended: !u.suspended, reason }), () => patch(u.id, { suspended: !u.suspended })); }} className={cn("inline-flex items-center gap-1 px-2.5 py-1.5", u.suspended ? "border border-line" : "border border-clay text-clay")}><Ban className="h-3 w-3" />{u.suspended ? "Unsuspend" : "Suspend"}</button>}
                <button onClick={() => setOpen(open === u.id ? null : u.id)} className="border border-line px-2.5 py-1.5">Roles</button>
              </div>
            </div>
            {open === u.id && (
              <div className="mt-3 flex flex-wrap gap-2 bg-paper p-3">
                {["seller", "accommodation_provider", "cleaning_provider", "inspector", "admin", "super_admin"].map((r) => {
                  const has = u.roles.includes(r);
                  const locked = (r === "admin" || r === "super_admin") && !me.superAdmin;
                  return (
                    <label key={r} className={cn("flex items-center gap-2 border bg-white px-3 py-1.5 text-xs", locked && "opacity-50")}>
                      <input type="checkbox" className="accent-forest" checked={has} disabled={pending || locked}
                        onChange={() => run(() => setRoleAction({ userId: u.id, role: r as never, grant: !has }), () => patch(u.id, { roles: has ? u.roles.filter((x) => x !== r) : [...u.roles, r] }))} />
                      {ROLE_LABEL[r]}
                    </label>
                  );
                })}
                {!me.superAdmin && <p className="w-full text-[11px] text-stone">Only a super admin can grant admin roles.</p>}
              </div>
            )}
          </li>
        ))}
        {!rows.length && <li className="p-6 text-sm text-stone">No users found.</li>}
      </ul>
    </div>
  );
}

/* --------------------------------------------------------------- reports & disputes */
function Cases({ cases, demo }: { cases: AdminCase[]; demo: boolean }) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { msg, pending, run } = useRunner(demo);
  if (!cases.length) return <div className="border border-dashed border-line bg-white p-8 text-sm text-stone">No reports or disputes. When a student reports a problem with a request, it appears here with their details so you can contact both sides and record the outcome.</div>;
  return (
    <div>
      <Flash msg={msg} />
      <ul className="space-y-3">
        {cases.map((c) => (
          <li key={c.id} className="border border-line bg-white p-4">
            <div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{c.title}</p><Pill s={c.status} /></div>
            <p className="mt-1 text-xs text-stone">From {c.by} · {c.byEmail} · {timeAgo(c.createdAt)}</p>
            <p className="mt-2 text-sm">{c.body}</p>
            {c.resolution && <p className="mt-2 text-sm text-forest">Outcome: {c.resolution}</p>}
            {(c.status === "open" || c.status === "reviewing") && (
              <div className="mt-3 space-y-2">
                <textarea className="field" rows={2} placeholder="Outcome / note (what you decided)" value={notes[c.id] ?? ""} onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })} />
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.1em]">
                  {c.status === "open" && <button disabled={pending} onClick={() => run(() => resolveCaseAction({ table: c.table, id: c.id, status: "reviewing" }))} className="border border-line px-3 py-1.5">Mark reviewing</button>}
                  <button disabled={pending} onClick={() => run(() => resolveCaseAction({ table: c.table, id: c.id, status: "resolved", resolution: notes[c.id] }))} className="bg-forest px-3 py-1.5 text-ivory">Resolve</button>
                  <button disabled={pending} onClick={() => run(() => resolveCaseAction({ table: c.table, id: c.id, status: "dismissed", resolution: notes[c.id] }))} className="px-3 py-1.5 text-stone">Dismiss</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* --------------------------------------------------------------- settings */
function SettingsForm({ initial, demo, canEdit }: { initial: AdminSettings; demo: boolean; canEdit: boolean }) {
  const [domains, setDomains] = useState(initial.allowed_email_domains.join("\n"));
  const [allow, setAllow] = useState(initial.allowlisted_emails.join("\n"));
  const [wa, setWa] = useState(initial.whatsapp_community_url);
  const [support, setSupport] = useState(initial.support_email);
  const { msg, pending, run } = useRunner(demo);
  const lines = (s: string) => s.split(/[\n,]/).map((x) => x.trim()).filter(Boolean);
  return (
    <div className="max-w-3xl">
      <h2 className="display text-3xl">Site settings</h2>
      {!canEdit && <p className="mt-2 text-sm text-clay">Only a super admin can change these.</p>}
      <div className="mt-6 space-y-6">
        <div>
          <label className="label" htmlFor="domains">Accepted NUST e-mail endings (one per line)</label>
          <textarea id="domains" rows={4} className="field font-mono" value={domains} onChange={(e) => setDomains(e.target.value)} placeholder={"e.g. one line per domain, without the @"} disabled={!canEdit} />
          <p className="mt-1 text-xs text-stone">Only e-mails ending in these can sign up. <strong>Confirm the exact domains with NUST IT</strong> — if this is empty, sign-up is closed.</p>
        </div>
        <div>
          <label className="label" htmlFor="allow">Extra e-mails allowed to sign up (one per line)</label>
          <textarea id="allow" rows={3} className="field font-mono" value={allow} onChange={(e) => setAllow(e.target.value)} disabled={!canEdit} />
          <p className="mt-1 text-xs text-stone">For people who aren&rsquo;t students but need an account — e.g. you, a hostel owner, or a cleaning provider.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="wa">WhatsApp community link</label><input id="wa" className="field" value={wa} onChange={(e) => setWa(e.target.value)} placeholder="https://chat.whatsapp.com/…" disabled={!canEdit} /></div>
          <div><label className="label" htmlFor="sup">Support e-mail</label><input id="sup" className="field" value={support} onChange={(e) => setSupport(e.target.value)} disabled={!canEdit} /></div>
        </div>
        <Flash msg={msg} />
        <button disabled={pending || !canEdit} onClick={() => run(() => saveSettingsAction({ allowed_email_domains: lines(domains), allowlisted_emails: lines(allow), whatsapp_community_url: wa.trim(), support_email: support.trim() }))}
          className="h-11 bg-forest px-8 text-[12px] font-semibold uppercase tracking-[0.14em] text-ivory disabled:opacity-50">{demo ? "Save (demo)" : "Save settings"}</button>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------- help */
function Help() {
  const steps: [string, string][] = [
    ["Every morning: Approvals", "New ads wait here. Approve good ones; reject with a reason if photos are poor, the price looks wrong, or the item isn't allowed. Sellers get a notification either way."],
    ["Verify students", "In Users, check a person's registration number looks right, then click Verify student. Their ads show a green “Verified student” badge — buyers trust these more."],
    ["Providers & inspectors", "Hostel owners and cleaning services must be approved: open Users → Roles and tick Accommodation provider or Cleaning provider. Tick Inspector for team members who check items."],
    ["Inspections", "When your team physically checks an item or room, record it under Inspections: score each point 1–5 and add notes. The green “Inspected” badge appears only after you approve the report."],
    ["Problems", "Reports & disputes shows complaints. Contact both students (their e-mails are shown), decide, write the outcome and click Resolve. Suspend users who break the rules."],
    ["Settings", "Set which NUST e-mail endings can sign up, add your WhatsApp community link and support e-mail."],
  ];
  return (
    <div className="max-w-3xl">
      <h2 className="display text-3xl">How to run NUSTStore</h2>
      <ol className="mt-6 space-y-4">
        {steps.map(([t, b], i) => (
          <li key={t} className="flex gap-4 border-b border-line pb-4"><span className="display w-8 shrink-0 text-3xl text-brass">{i + 1}</span><div><p className="font-semibold">{t}</p><p className="mt-1 text-sm text-stone">{b}</p></div></li>
        ))}
      </ol>
      <p className="mt-6 text-sm text-stone">Tip: bookmark <Link href="/admin" className="text-forest underline">/admin</Link>. Only accounts you&rsquo;ve given the Admin role can open it.</p>
    </div>
  );
}

function InspectionBuilder({ subjects, templates, demo }: { subjects: AdminData["subjects"]; templates: Record<TemplateKey, TemplateDef>; demo: boolean }) {
  const [subjectId, setSubjectId] = useState(subjects.find((x) => !x.inspected)?.id ?? subjects[0]?.id);
  const subject = subjects.find((x) => x.id === subjectId);
  const [tplKey, setTplKey] = useState<TemplateKey>(subject ? templateFor(subject.module) : "item_general");
  const tpl = templates[tplKey];
  const [scores, setScores] = useState<Record<string, number>>({});
  const [team, setTeam] = useState("NUSTStore Quality Team");
  const [notes, setNotes] = useState("");
  const [approve, setApprove] = useState(true);
  const [r, setR] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const rows = tpl.criteria.map((c) => ({ ...c, score: scores[c.key] ?? 4 }));
  const total = useMemo(() => weightedScore(rows), [rows]);

  const allowed: TemplateKey[] = subject?.module === "stay" ? ["accommodation"] : subject?.module === "care" ? ["cleaning_service"] : ["item_general", "item_electrical"];

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-7">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="subj">Listing to inspect</label>
            <select id="subj" className="field" value={subjectId} onChange={(e) => {
              setSubjectId(e.target.value); const s = subjects.find((x) => x.id === e.target.value);
              if (s) setTplKey(templateFor(s.module)); setScores({}); setR(null);
            }}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.inspected ? "✓ " : ""}{MODULES[s.module].label} — {s.title}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="tpl">Template</label>
            <select id="tpl" className="field" value={tplKey} onChange={(e) => { setTplKey(e.target.value as TemplateKey); setScores({}); }}>
              {allowed.map((k) => <option key={k} value={k}>{templates[k].name}</option>)}
            </select>
          </div>
        </div>
        <div className="divide-y divide-line border border-line bg-white">
          {rows.map((c) => (
            <div key={c.key} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div><p className="text-sm font-medium">{c.label} <span className="text-xs text-stone">· {c.weight}%</span></p><p className="text-xs text-stone">{c.hint}</p></div>
              <div className="flex gap-1" role="radiogroup" aria-label={c.label}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={c.score === n} onClick={() => setScores({ ...scores, [c.key]: n })}
                    className={cn("h-9 w-9 border text-sm", c.score >= n ? "border-forest bg-forest text-ivory" : "border-line bg-white")}>{n}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="team">Inspector / team</label><input id="team" className="field" value={team} onChange={(e) => setTeam(e.target.value)} /></div>
          <div><label className="label" htmlFor="evidence">Inspection photographs</label><input id="evidence" type="file" accept="image/*" multiple className="block w-full pt-2 text-sm" /></div>
        </div>
        <div><label className="label" htmlFor="notes">Inspection notes</label><textarea id="notes" rows={4} className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What was tested, defects found, anything the student should know" /></div>
      </div>
      <aside className="lg:col-span-5">
        <div className="sticky top-24 border border-line bg-white p-6">
          <p className="eyebrow text-stone">Weighted score</p>
          <p className="display mt-2 text-6xl text-forest">{total.toFixed(2)}</p>
          <p className="text-sm text-stone">{scoreLabel(total)} · Σ(score × weight) ÷ Σ weight</p>
          {subject?.inspected && <p className="mt-4 flex items-center gap-2 text-sm text-forest"><CheckCircle2 className="h-4 w-4" />Already has an approved report ({subject.score?.toFixed(2)}). A new report will replace it once approved.</p>}
          <label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-forest" checked={approve} onChange={(e) => setApprove(e.target.checked)} />Approve & publish badge now (admins only)</label>
          {r && <p role="status" className={cn("mt-4 text-sm", r.ok ? "text-forest" : "text-clay")}>{r.ok ? r.message : r.error}</p>}
          <button disabled={pending || !subject} onClick={() => start(async () => setR(await saveInspectionAction({
            subjectType: subject!.module === "stay" ? "accommodation" : subject!.module === "care" ? "cleaning_service" : "item",
            subjectId: subject!.id, templateKey: tplKey, inspection_team: team, notes, approve,
            scores: rows.map((x) => ({ key: x.key, weight: x.weight, score: x.score })),
          })))} className="mt-6 h-12 w-full bg-forest text-[12px] font-semibold uppercase tracking-[0.14em] text-ivory disabled:opacity-60">
            {pending ? "Saving…" : demo ? "Calculate (demo)" : "Save inspection report"}
          </button>
          <p className="mt-3 text-[11px] text-stone">Badges can be suspended later from the report. Seller descriptions and student reviews are never merged into this score.</p>
        </div>
      </aside>
    </div>
  );
}

function WeightsEditor({ templates, setTemplates, demo }: { templates: Record<TemplateKey, TemplateDef>; setTemplates: (t: Record<TemplateKey, TemplateDef>) => void; demo: boolean }) {
  const [key, setKey] = useState<TemplateKey>("item_general");
  const [r, setR] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const tpl = templates[key];
  const total = tpl.criteria.reduce((a, c) => a + c.weight, 0);
  const setW = (k: string, w: number) => setTemplates({ ...templates, [key]: { ...tpl, criteria: tpl.criteria.map((c) => (c.key === k ? { ...c, weight: w } : c)) } });
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="display text-3xl">Inspection weights</h2>
        <p className="mt-1 text-sm text-stone">Each category has its own template. Weights must total 100%.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(templates) as TemplateKey[]).map((k) => (
          <button key={k} onClick={() => { setKey(k); setR(null); }} className={cn("border px-3 py-2 text-[13px]", key === k ? "border-forest bg-forest text-ivory" : "border-line bg-white")}>{templates[k].name}</button>
        ))}
      </div>
      <p className="text-xs text-stone">Applies to: {tpl.appliesTo}</p>
      <div className="divide-y divide-line border border-line bg-white">
        {tpl.criteria.map((c) => (
          <div key={c.key} className="flex items-center gap-4 p-4">
            <span className="flex-1 text-sm">{c.label}</span>
            <input type="range" min={0} max={50} value={c.weight} onChange={(e) => setW(c.key, Number(e.target.value))} className="w-40 accent-forest" aria-label={`${c.label} weight`} />
            <input type="number" min={0} max={100} value={c.weight} onChange={(e) => setW(c.key, Number(e.target.value))} className="field !w-20 !py-1.5 text-right" aria-label={`${c.label} weight percent`} />
          </div>
        ))}
        <div className={cn("flex justify-between p-4 text-sm font-semibold", total === 100 ? "text-forest" : "text-clay")}><span>Total</span><span>{total}%</span></div>
      </div>
      {r && <p role="status" className={cn("text-sm", r.ok ? "text-forest" : "text-clay")}>{r.ok ? r.message : r.error}</p>}
      <button disabled={pending} onClick={() => start(async () => setR(await saveWeightsAction({ templateKey: key, weights: Object.fromEntries(tpl.criteria.map((c) => [c.key, c.weight])) })))}
        className="h-11 bg-forest px-8 text-[12px] font-semibold uppercase tracking-[0.14em] text-ivory">{demo ? "Validate weights (demo)" : "Save weights"}</button>
      <div className="border-t border-line pt-6">
        <h3 className="display text-2xl">Registration</h3>
        <p className="mt-2 text-sm text-stone">Accepted NUST e-mail domains are stored in <code>platform_settings.allowed_email_domains</code> and mirrored by <code>NUSTSTORE_ALLOWED_EMAIL_DOMAINS</code>. Registration stays closed until they are set — confirm the exact domains with NUST IT before enabling.</p>
      </div>
    </div>
  );
}
