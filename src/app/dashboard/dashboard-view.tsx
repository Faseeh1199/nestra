"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  LayoutGrid, Package, Inbox, CalendarRange, ShoppingBag, Tag, Repeat2, Gift, Sparkles, BedDouble, Heart, Bell, Star, Settings, LogOut, Plus, Building2,
} from "lucide-react";
import type { DashData, DashRequest, ReqKind } from "@/lib/data/dashboard";
import { useActivity, useWishlist, setActivityStatus, clearActivity, type Activity } from "@/lib/local-store";
import { updateRequestStatusAction, signOutAction, openDisputeAction, setMyListingStatusAction, updateRoomsAction, markNotificationsReadAction } from "@/app/actions";
import { Photo } from "@/components/photo";
import { EmptyState } from "@/components/section";
import { Button } from "@/components/ui/button";
import { cn, timeAgo } from "@/lib/utils";

const TABS = [
  { k: "overview", l: "Overview", I: LayoutGrid },
  { k: "listings", l: "My listings", I: Package },
  { k: "requests", l: "Requests", I: Inbox },
  { k: "rentals", l: "My rentals", I: CalendarRange },
  { k: "purchases", l: "My purchases", I: ShoppingBag },
  { k: "sales", l: "My sales", I: Tag },
  { k: "swaps", l: "My swaps", I: Repeat2 },
  { k: "donations", l: "My donations", I: Gift },
  { k: "care", l: "Cleaning bookings", I: Sparkles },
  { k: "stays", l: "Stay inquiries", I: BedDouble },
  { k: "properties", l: "Provider tools", I: Building2 },
  { k: "favourites", l: "Favourites", I: Heart },
  { k: "notifications", l: "Notifications", I: Bell },
  { k: "reviews", l: "My reviews", I: Star },
  { k: "profile", l: "Profile settings", I: Settings },
] as const;

const KIND_LABEL: Record<ReqKind, string> = { rental: "Rental", swap: "Swap", purchase: "Purchase", donation: "Donation", stay: "Stay", care: "Cleaning" };
const STATUS_STYLE: Record<string, string> = {
  pending: "bg-beige text-charcoal", pending_review: "bg-beige text-charcoal", accepted: "bg-sage-soft text-forest", confirmed: "bg-sage-soft text-forest",
  in_progress: "bg-sage-soft text-forest", completed: "bg-forest text-ivory", active: "bg-forest text-ivory", rejected: "bg-clay/10 text-clay", cancelled: "bg-line text-stone", disputed: "bg-clay text-white",
};

function Status({ s }: { s: string }) {
  return <span className={cn("inline-block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]", STATUS_STYLE[s] ?? "bg-line")}>{s.replace("_", " ")}</span>;
}

/* In demo mode, browser-saved activity is shown as "outgoing" requests. */
function fromActivity(a: Activity): DashRequest | null {
  if (a.kind === "listing") return null;
  return { id: a.id, kind: a.kind, direction: "out", title: a.title, detail: a.detail, status: a.status, createdAt: a.createdAt, href: a.href };
}

export function DashboardView({ demo, data, initialTab }: { demo: boolean; data: DashData | null; initialTab: string }) {
  const [tab, setTab] = useState(TABS.some((t) => t.k === initialTab) ? initialTab : "overview");
  const activity = useActivity();
  const wish = useWishlist();

  const requests: DashRequest[] = useMemo(
    () => (demo ? activity.map(fromActivity).filter(Boolean) as DashRequest[] : data?.requests ?? []),
    [demo, activity, data],
  );
  const listings = demo
    ? activity.filter((a) => a.kind === "listing").map((a) => ({ id: a.id, kind: "item" as const, title: a.title, type: a.detail.split(" ")[1] ?? "item", status: a.status, createdAt: a.createdAt, href: "#", reason: null }))
    : data?.listings ?? [];
  const name = data?.profile?.full_name || (demo ? "Demo student" : "Student");
  const roles = data?.roles ?? (demo ? ["student"] : []);
  const incoming = requests.filter((r) => r.direction === "in");
  const outgoing = requests.filter((r) => r.direction === "out");
  const by = (k: ReqKind, dir?: "in" | "out") => requests.filter((r) => r.kind === k && (!dir || r.direction === dir));

  const change = (r: DashRequest, status: string) => {
    if (demo) { setActivityStatus(r.id, status); return; }
    void updateRequestStatusAction({ kind: r.kind, id: r.id, status }).then(() => location.reload());
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
      {demo && (
        <div className="mb-8 border border-brass/40 bg-beige/50 p-4 text-sm">
          <strong>Dashboard preview (demo mode).</strong> You&rsquo;re not signed in because the database isn&rsquo;t connected. Requests you made on this device appear below and can be accepted or cancelled to preview each workflow — nothing leaves your browser.
          {activity.length > 0 && <button onClick={clearActivity} className="ml-2 underline">Clear demo activity</button>}
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="eyebrow text-brass">My NUSTStore</p>
          <h1 className="display mt-1 text-5xl">Hello, {name.split(" ")[0]}.</h1>
          <p className="mt-1 text-sm text-stone">{roles.map((r) => r.replace("_", " ")).join(" · ")}{data?.profile?.student_verified ? " · Verified student" : ""}</p>
        </div>
        <div className="flex gap-2">
          {roles.some((r) => r === "admin" || r === "super_admin" || r === "inspector") && <Button asChild variant="outline"><Link href="/admin">Admin panel</Link></Button>}
          <Button asChild><Link href="/sell"><Plus className="h-4 w-4" />New listing</Link></Button>
          {!demo && <form action={signOutAction}><Button variant="outline" type="submit"><LogOut className="h-4 w-4" />Sign out</Button></form>}
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr]">
        <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0" aria-label="Dashboard sections">
          {TABS.filter((t) => t.k !== "properties" || roles.some((r) => r === "accommodation_provider" || r === "cleaning_provider") || demo).map(({ k, l, I }) => (
            <button key={k} onClick={() => { setTab(k); history.replaceState(null, "", `?tab=${k}`); if (k === "notifications" && !demo) void markNotificationsReadAction(); }}
              className={cn("flex shrink-0 items-center gap-3 px-3 py-2.5 text-left text-[13px] transition-colors", tab === k ? "bg-forest text-ivory" : "hover:bg-sage-mist")}>
              <I className="h-4 w-4" strokeWidth={1.6} />{l}
              {k === "notifications" && !demo && (data?.notifications.filter((n) => !n.read).length ?? 0) > 0 && <span className="ml-auto rounded-full bg-clay px-1.5 text-[10px] text-white">{data!.notifications.filter((n) => !n.read).length}</span>}
              {k === "requests" && incoming.filter((r) => r.status === "pending").length > 0 && <span className="ml-auto rounded-full bg-brass px-1.5 text-[10px] text-white">{incoming.filter((r) => r.status === "pending").length}</span>}
            </button>
          ))}
        </nav>

        <section className="min-w-0">
          {tab === "overview" && (
            <div className="space-y-10">
              <div className="grid grid-cols-2 gap-px border border-line bg-line md:grid-cols-4">
                {[
                  { l: "Active listings", n: listings.length }, { l: "Requests sent", n: outgoing.length },
                  { l: "Requests received", n: incoming.length }, { l: "Saved items", n: wish.length },
                ].map((s) => <div key={s.l} className="bg-white p-5"><p className="display text-4xl text-forest">{s.n}</p><p className="mt-1 text-xs text-stone">{s.l}</p></div>)}
              </div>
              <div>
                <h2 className="display mb-4 text-3xl">Recent activity</h2>
                <RequestList items={requests.slice(0, 6)} onChange={change} demo={demo} />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {[["Find a stay", "/stay"], ["Rent something", "/rent"], ["Book cleaning", "/care"]].map(([l, h]) => (
                  <Link key={h} href={h} className="border border-line bg-white p-5 text-sm font-semibold hover:border-forest">{l} →</Link>
                ))}
              </div>
            </div>
          )}
          {tab === "listings" && (
            listings.length ? <MyListings listings={listings} demo={demo} /> : <EmptyState title="No listings yet" body="Sell, rent out, swap or donate something in a few minutes." action={<Button asChild><Link href="/sell">Create a listing</Link></Button>} />
          )}
          {tab === "requests" && (
            <div className="space-y-10">
              <div><h2 className="display mb-1 text-3xl">Received</h2><p className="mb-4 text-sm text-stone">Requests on your listings, services and properties. Accept to share contact details.</p>
                <RequestList items={incoming} onChange={change} demo={demo} manage /></div>
              <div><h2 className="display mb-4 text-3xl">Sent</h2><RequestList items={outgoing} onChange={change} demo={demo} /></div>
            </div>
          )}
          {tab === "rentals" && <RequestList items={by("rental", "out")} onChange={change} demo={demo} empty={["No rentals yet", "Borrow a camera, calculator or fridge from a fellow student.", "/rent"]} />}
          {tab === "purchases" && <RequestList items={by("purchase", "out")} onChange={change} demo={demo} empty={["No purchase requests", "Browse pre-owned essentials from NUST students.", "/shop"]} />}
          {tab === "sales" && <RequestList items={by("purchase", "in")} onChange={change} demo={demo} manage empty={["No sales inquiries yet", "When buyers send requests or offers on your items, they'll appear here.", "/sell"]} />}
          {tab === "swaps" && <RequestList items={by("swap")} onChange={change} demo={demo} manage empty={["No swaps yet", "Propose an exchange or list something to swap.", "/swap"]} />}
          {tab === "donations" && <RequestList items={by("donation")} onChange={change} demo={demo} manage empty={["No donation activity", "Request a free item or give something away.", "/donate"]} />}
          {tab === "care" && <RequestList items={by("care")} onChange={change} demo={demo} empty={["No cleaning bookings", "Book sneaker, bag or mattress cleaning.", "/care"]} />}
          {tab === "stays" && <RequestList items={by("stay", "out")} onChange={change} demo={demo} empty={["No inquiries yet", "Find a room near NUST and send an inquiry.", "/stay"]} />}
          {tab === "properties" && (
            <div className="space-y-6">
              <h2 className="display text-3xl">Provider tools</h2>
              {roles.includes("accommodation_provider") || roles.includes("cleaning_provider") ? (
                <>
                  <RequestList items={requests.filter((r) => (r.kind === "stay" || r.kind === "care") && r.direction === "in")} onChange={change} demo={demo} manage />
                  <p className="text-sm text-stone">Create and edit properties or services, upload photos and update room availability from the listings table. New and edited listings return to admin review.</p>
                </>
              ) : (
                <div className="border border-line bg-white p-6 text-sm">
                  <p>Accommodation and cleaning providers must be approved by the NUSTStore team before they can list. Approved providers can create listings, upload photographs, update room availability and respond to inquiries here.</p>
                  <Button asChild variant="outline" className="mt-4"><Link href="/support?topic=accommodation-provider">Apply as a provider</Link></Button>
                </div>
              )}
            </div>
          )}
          {tab === "favourites" && (
            wish.length ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {wish.map((w) => <Link key={w.id} href={w.href} className="group"><Photo src={w.image} alt={w.title} className="aspect-square" /><p className="mt-2 line-clamp-1 text-sm group-hover:underline">{w.title}</p><p className="text-sm font-semibold text-forest">{w.price}</p></Link>)}
              </div>
            ) : <EmptyState title="No favourites" body="Tap the heart on any listing to save it." />
          )}
          {tab === "notifications" && (
            demo ? (
              <ul className="divide-y divide-line border-y border-line">
                {activity.length ? activity.map((a) => <li key={a.id} className="py-4 text-sm"><p className="font-medium">Your {a.kind} request for “{a.title}” is {a.status.replace("_", " ")}</p><p className="text-xs text-stone">{timeAgo(a.createdAt)} · demo</p></li>)
                  : <li className="py-8 text-sm text-stone">No notifications. With the database connected you&rsquo;ll be notified about approvals, requests, proposals, bookings, inspections and disputes.</li>}
              </ul>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {(data?.notifications ?? []).map((n) => <li key={n.id} className={cn("py-4 text-sm", !n.read && "font-semibold")}>{n.link ? <Link href={n.link} className="hover:underline">{n.title}</Link> : n.title}<p className="text-xs font-normal text-stone">{n.body} · {timeAgo(n.createdAt)}</p></li>)}
                {!data?.notifications.length && <li className="py-8 text-sm text-stone">You&rsquo;re all caught up.</li>}
              </ul>
            )
          )}
          {tab === "reviews" && (
            data?.reviews.length ? (
              <ul className="space-y-3">{data.reviews.map((r) => <li key={r.id} className="border border-line bg-white p-4 text-sm"><p>{"★".repeat(r.rating)}</p><p className="mt-1">{r.body}</p></li>)}</ul>
            ) : <EmptyState title="No reviews yet" body="After a completed rental, purchase, swap or booking you can review the other student or service." />
          )}
          {tab === "profile" && <Profile data={data} demo={demo} />}
        </section>
      </div>
    </div>
  );
}

function RequestList({ items, onChange, demo, manage = false, empty }: {
  items: DashRequest[]; onChange: (r: DashRequest, s: string) => void; demo: boolean; manage?: boolean; empty?: [string, string, string];
}) {
  const [disputeFor, setDisputeFor] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!items.length) {
    return empty ? <EmptyState title={empty[0]} body={empty[1]} action={<Button asChild variant="outline"><Link href={empty[2]}>Explore</Link></Button>} />
      : <p className="border border-dashed border-line bg-white p-6 text-sm text-stone">Nothing here yet.</p>;
  }
  return (
    <ul className="divide-y divide-line border border-line bg-white">
      {items.map((r) => (
        <li key={r.id} className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.12em] text-stone">{KIND_LABEL[r.kind]} · {r.direction === "in" ? "received" : "sent"} · {timeAgo(r.createdAt)}</p>
              <p className="mt-1 font-medium">{r.href ? <Link href={r.href} className="hover:underline">{r.title}</Link> : r.title}</p>
              <p className="mt-0.5 line-clamp-1 text-sm text-stone">{r.detail}</p>
              {r.contact && (
                <p className="mt-2 text-sm">Contact: <a href={`tel:${r.contact}`} className="font-semibold text-forest underline">{r.contact}</a>
                  {" · "}<a href={`https://wa.me/${r.contact.replace(/^0/, "92").replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="font-semibold text-forest underline">WhatsApp</a></p>
              )}
              {!r.contact && r.status === "pending" && <p className="mt-1 text-[11px] text-stone">Phone numbers are shared once this request is accepted.</p>}
            </div>
            <Status s={r.status} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.1em]">
            {manage && r.direction === "in" && r.status === "pending" && (
              <>
                <button onClick={() => onChange(r, "accepted")} className="bg-forest px-3 py-1.5 text-ivory">Accept</button>
                <button onClick={() => onChange(r, "rejected")} className="border border-line px-3 py-1.5">Decline</button>
              </>
            )}
            {r.direction === "out" && r.status === "pending" && <button onClick={() => onChange(r, "cancelled")} className="border border-line px-3 py-1.5">Cancel</button>}
            {demo && r.direction === "out" && r.status === "pending" && <button onClick={() => onChange(r, "accepted")} className="border border-dashed border-forest px-3 py-1.5 text-forest">Simulate acceptance</button>}
            {r.status === "accepted" && r.kind === "rental" && <button onClick={() => onChange(r, "confirmed")} className="bg-forest px-3 py-1.5 text-ivory">Confirm booking</button>}
            {["accepted", "confirmed", "in_progress"].includes(r.status) && <button onClick={() => onChange(r, "completed")} className="border border-forest px-3 py-1.5 text-forest">Mark completed</button>}
            {["accepted", "confirmed", "in_progress", "completed"].includes(r.status) && <button onClick={() => setDisputeFor(disputeFor === r.id ? null : r.id)} className="px-3 py-1.5 text-clay">Report a problem</button>}
          </div>
          {disputeFor === r.id && (
            <form className="mt-3 space-y-2" onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                const res = await openDisputeAction({ contextType: r.kind, contextId: r.id, description: text });
                setMsg(res.ok ? res.message ?? "Dispute opened." : res.fieldErrors?.description ?? res.error ?? "Could not open dispute.");
                if (res.ok) { setDisputeFor(null); setText(""); if (demo) onChange(r, "disputed"); }
              });
            }}>
              <textarea className="field" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="What went wrong? Include dates and what you've tried." />
              <button disabled={pending} className="bg-clay px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-white">Open dispute</button>
            </form>
          )}
          {msg && disputeFor === null && <p className="mt-2 text-xs text-stone">{msg}</p>}
        </li>
      ))}
    </ul>
  );
}

function Profile({ data, demo }: { data: DashData | null; demo: boolean }) {
  const p = data?.profile;
  return (
    <div className="max-w-2xl border border-line bg-white p-6">
      <h2 className="display text-3xl">Profile settings</h2>
      {demo && <p className="mt-2 text-sm text-stone">Sign-in is disabled in demo mode, so there&rsquo;s no profile to edit.</p>}
      <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
        {[["Full name", p?.full_name], ["NUST e-mail", p?.email], ["Registration no.", p?.registration_number], ["School", p?.school], ["Hostel / residence", p?.hostel], ["Contact number (private)", p?.contact_number]].map(([k, v]) => (
          <div key={k}><dt className="label">{k}</dt><dd className="border border-line bg-paper px-3 py-2.5">{v || "—"}</dd></div>
        ))}
      </dl>
      <p className="mt-6 text-xs text-stone">Student verification status is set by NUSTStore administrators and cannot be changed here.</p>
    </div>
  );
}

const STATUS_HELP: Record<string, string> = {
  pending_review: "Waiting for admin approval — usually within 24 hours.",
  active: "Live — buyers can see it.",
  paused: "Paused — hidden from buyers.",
  rejected: "Not approved. Edit and resubmit, or contact support.",
  completed: "Sold / completed.",
  archived: "Archived.",
  reserved: "Reserved.",
};

function MyListings({ listings, demo }: { listings: DashData["listings"]; demo: boolean }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const act = (id: string, status: "paused" | "active" | "completed" | "delete") => {
    if (status === "delete" && !confirm("Delete this ad permanently?")) return;
    start(async () => {
      const r = await setMyListingStatusAction({ id, status });
      if (demo) { setActivityStatus(id, status === "delete" ? "archived" : status); setMsg("Demo: changed in this browser only."); return; }
      setMsg(r.ok ? r.message ?? "Done." : r.error ?? "Something went wrong.");
      if (r.ok) location.reload();
    });
  };
  return (
    <div>
      {msg && <p role="status" className="mb-3 bg-sage-mist p-3 text-sm">{msg}</p>}
      <ul className="divide-y divide-line border border-line bg-white">
        {listings.map((l) => (
          <li key={l.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.12em] text-stone">{l.type} · {timeAgo(l.createdAt)}</p>
                <p className="mt-1 font-medium">{l.href !== "#" && l.status === "active" ? <Link href={l.href} className="hover:underline">{l.title}</Link> : l.title}</p>
                <p className="mt-0.5 text-xs text-stone">{STATUS_HELP[l.status] ?? ""}</p>
                {l.status === "rejected" && l.reason && <p className="mt-1 text-sm text-clay">Reason: {l.reason}</p>}
              </div>
              <Status s={l.status} />
            </div>
            {l.kind === "stay" && !demo && <RoomsEditor id={l.id} />}
            {l.kind === "item" && (
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[0.1em]">
                {!demo && ["active", "paused", "rejected", "pending_review"].includes(l.status) && <Link href={`/sell?edit=${l.id}`} className="border border-line px-3 py-1.5">Edit</Link>}
                {l.status === "active" && <button disabled={pending} onClick={() => act(l.id, "paused")} className="border border-line px-3 py-1.5">Pause</button>}
                {l.status === "paused" && <button disabled={pending} onClick={() => act(l.id, "active")} className="bg-forest px-3 py-1.5 text-ivory">Resume</button>}
                {["active", "paused", "reserved"].includes(l.status) && <button disabled={pending} onClick={() => act(l.id, "completed")} className="border border-forest px-3 py-1.5 text-forest">Mark as sold</button>}
                <button disabled={pending} onClick={() => act(l.id, "delete")} className="px-3 py-1.5 text-clay">Delete</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function RoomsEditor({ id }: { id: string }) {
  const [rooms, setRooms] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form className="mt-3 flex flex-wrap items-center gap-2 text-sm" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await updateRoomsAction({ id, rooms: Number(rooms) }); setMsg(r.ok ? r.message ?? "Saved." : r.error ?? "Error"); }); }}>
      <label htmlFor={`rooms-${id}`} className="text-stone">Rooms available now</label>
      <input id={`rooms-${id}`} type="number" min={0} value={rooms} onChange={(e) => setRooms(e.target.value)} className="field !w-24 !py-1.5" required />
      <button disabled={pending} className="bg-forest px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-ivory">Update</button>
      {msg && <span className="text-xs text-stone">{msg}</span>}
    </form>
  );
}
