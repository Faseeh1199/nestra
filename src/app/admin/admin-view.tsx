"use client";

import { useMemo, useState, useTransition } from "react";
import { ShieldCheck, Users, ClipboardList, Settings2, Activity, AlertTriangle, CheckCircle2 } from "lucide-react";
import { TEMPLATES, weightedScore, scoreLabel, type TemplateDef } from "@/lib/inspection";
import { saveInspectionAction, saveWeightsAction, type ActionResult } from "@/app/actions";
import type { Module, TemplateKey } from "@/lib/types";
import { MODULES } from "@/lib/modules";
import { cn, timeAgo } from "@/lib/utils";

export interface AdminData {
  stats: { students: number | null; activeListings: number; pendingApprovals: number | null; rentals: number | null; swaps: number | null; sales: number | null; donations: number; accommodation: number; cleaning: number | null; completed: number };
  subjects: { id: string; title: string; module: Module; inspected: boolean; score: number | null }[];
  log: { id: string; action: string; entity: string; at: string }[];
  pending: { id: string; title: string; type: string; at: string }[];
}

const TABS = [
  { k: "overview", l: "Overview", I: Activity },
  { k: "inspections", l: "Inspections", I: ShieldCheck },
  { k: "approvals", l: "Approvals", I: ClipboardList },
  { k: "users", l: "Users & roles", I: Users },
  { k: "disputes", l: "Reports & disputes", I: AlertTriangle },
  { k: "settings", l: "Platform settings", I: Settings2 },
];

const templateFor = (m: Module): TemplateKey => (m === "stay" ? "accommodation" : m === "care" ? "cleaning_service" : "item_general");

export function AdminView({ demo, data }: { demo: boolean; data: AdminData }) {
  const [tab, setTab] = useState("overview");
  const [templates, setTemplates] = useState<Record<TemplateKey, TemplateDef>>(TEMPLATES);
  const s = data.stats;
  const tiles: [string, number | null][] = [
    ["Registered students", s.students], ["Active listings", s.activeListings], ["Pending approvals", s.pendingApprovals],
    ["Rental requests", s.rentals], ["Swap requests", s.swaps], ["Sales inquiries", s.sales],
    ["Donations", s.donations], ["Accommodation listings", s.accommodation], ["Cleaning bookings", s.cleaning], ["Completed transactions", s.completed],
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
      {demo && (
        <div className="mb-8 border border-brass/40 bg-beige/50 p-4 text-sm">
          <strong>Admin preview (demo mode).</strong> With Supabase connected this page is restricted on the server to the admin, super-admin and inspector roles. Figures marked “—” need the live database; nothing you do here is stored.
        </div>
      )}
      <p className="eyebrow text-brass">Operations</p>
      <h1 className="display mt-1 text-5xl">NESTRA admin</h1>

      <div className="no-scrollbar mt-8 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map(({ k, l, I }) => (
          <button key={k} onClick={() => setTab(k)} className={cn("flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-[13px]", tab === k ? "border-forest font-semibold text-forest" : "border-transparent text-stone hover:text-charcoal")}>
            <I className="h-4 w-4" strokeWidth={1.6} />{l}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === "overview" && (
          <div className="space-y-10">
            <div className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
              {tiles.map(([l, n]) => <div key={l} className="bg-white p-5"><p className="display text-4xl text-forest">{n ?? "—"}</p><p className="mt-1 text-xs text-stone">{l}</p></div>)}
            </div>
            <div className="grid gap-8 lg:grid-cols-2">
              <div>
                <h2 className="display mb-3 text-2xl">Inspection coverage</h2>
                <div className="border border-line bg-white p-5">
                  {(["stay", "rent", "swap", "sale", "donate", "care"] as Module[]).map((m) => {
                    const all = data.subjects.filter((x) => x.module === m);
                    const done = all.filter((x) => x.inspected).length;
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
                <h2 className="display mb-3 text-2xl">Activity log</h2>
                <ul className="divide-y divide-line border border-line bg-white text-sm">
                  {data.log.length ? data.log.map((l) => <li key={l.id} className="flex justify-between p-3"><span><code className="text-xs">{l.action}</code> · {l.entity}</span><span className="text-stone">{timeAgo(l.at)}</span></li>)
                    : <li className="p-4 text-stone">{demo ? "Administrative actions are logged to activity_logs when the database is connected." : "No activity yet."}</li>}
                </ul>
              </div>
            </div>
          </div>
        )}

        {tab === "inspections" && <InspectionBuilder subjects={data.subjects} templates={templates} demo={demo} />}

        {tab === "approvals" && (
          <div>
            <p className="mb-4 text-sm text-stone">New and edited listings enter <code>pending_review</code>. Only staff can set <code>active</code> or <code>rejected</code> — enforced by database triggers, not just this screen.</p>
            <ul className="divide-y divide-line border border-line bg-white text-sm">
              {data.pending.length ? data.pending.map((p) => <li key={p.id} className="flex justify-between p-3"><span>{p.title} <span className="text-stone">· {p.type}</span></span><span className="text-stone">{timeAgo(p.at)}</span></li>)
                : <li className="p-6 text-stone">{demo ? "The approval queue reads from the database. No queue in demo mode." : "Queue is empty."}</li>}
            </ul>
          </div>
        )}

        {tab === "users" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="border border-line bg-white p-6 text-sm">
              <h2 className="display text-2xl">Roles</h2>
              <ul className="mt-4 space-y-2">
                {[["Student", "Default for every verified account"], ["Seller / Lender", "Granted on first approved listing"], ["Accommodation Provider", "Admin-approved; can list properties"], ["Cleaning Service Provider", "Admin-approved; specialist services need qualification sign-off"], ["Inspector", "Records inspection reports"], ["Admin", "Approvals, inspections, disputes, settings"], ["Super Admin", "Can grant admin roles"]].map(([r, d]) => (
                  <li key={r} className="flex justify-between gap-4 border-b border-line pb-2 last:border-0"><span className="font-medium">{r}</span><span className="text-right text-stone">{d}</span></li>
                ))}
              </ul>
            </div>
            <div className="border border-line bg-white p-6 text-sm">
              <h2 className="display text-2xl">Student verification</h2>
              <p className="mt-3 text-stone">Accounts are created only for accepted institutional e-mail domains (checked in the app and again by a database trigger). The <em>Verified student</em> mark is set by staff after the registration number is checked, and users cannot change it themselves (enforced by row-level security).</p>
            </div>
          </div>
        )}

        {tab === "disputes" && (
          <div className="border border-line bg-white p-6 text-sm">
            <h2 className="display text-2xl">Reports & disputes</h2>
            <p className="mt-3 text-stone">Students open disputes from any accepted or completed request. Each moves through <code>open → reviewing → resolved / dismissed</code> with the resolver and resolution recorded.</p>
            {demo && <p className="mt-3 text-stone">No disputes are stored in demo mode.</p>}
          </div>
        )}

        {tab === "settings" && <WeightsEditor templates={templates} setTemplates={setTemplates} demo={demo} />}
      </div>
    </div>
  );
}

function InspectionBuilder({ subjects, templates, demo }: { subjects: AdminData["subjects"]; templates: Record<TemplateKey, TemplateDef>; demo: boolean }) {
  const [subjectId, setSubjectId] = useState(subjects.find((x) => !x.inspected)?.id ?? subjects[0]?.id);
  const subject = subjects.find((x) => x.id === subjectId);
  const [tplKey, setTplKey] = useState<TemplateKey>(subject ? templateFor(subject.module) : "item_general");
  const tpl = templates[tplKey];
  const [scores, setScores] = useState<Record<string, number>>({});
  const [team, setTeam] = useState("NESTRA Quality Team");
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
        <p className="mt-2 text-sm text-stone">Accepted NUST e-mail domains are stored in <code>platform_settings.allowed_email_domains</code> and mirrored by <code>NESTRA_ALLOWED_EMAIL_DOMAINS</code>. Registration stays closed until they are set — confirm the exact domains with NUST IT before enabling.</p>
      </div>
    </div>
  );
}
