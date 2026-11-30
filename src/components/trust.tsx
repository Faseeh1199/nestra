import { BadgeCheck, ShieldCheck, Star, ClipboardCheck, MessageSquareQuote, Tag, CalendarDays, UserRound } from "lucide-react";
import type { InspectionReport, ReviewSummary } from "@/lib/types";
import { reportScore, scoreLabel, TEMPLATES } from "@/lib/inspection";
import { cn, formatDate } from "@/lib/utils";
import { Photo } from "./photo";

export function Stars({ value, size = 14, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star className="absolute inset-0 text-line" style={{ width: size, height: size }} strokeWidth={1.5} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="fill-brass text-brass" style={{ width: size, height: size }} strokeWidth={1.5} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Compact badge – rendered ONLY when an approved inspection exists. */
export function InspectionBadge({ report, className }: { report: InspectionReport | null; className?: string }) {
  const s = reportScore(report);
  if (s == null) return null;
  return (
    <span className={cn("inline-flex items-center gap-1.5 bg-forest px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ivory", className)}>
      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
      Inspected {s.toFixed(2)}
    </span>
  );
}

export function VerifiedStayBadge({ verifiedAt, className }: { verifiedAt: string | null; className?: string }) {
  if (!verifiedAt) return null;
  return (
    <span className={cn("inline-flex items-center gap-1.5 bg-ivory px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-forest", className)}>
      <BadgeCheck className="h-3.5 w-3.5" strokeWidth={1.8} /> Verified visit
    </span>
  );
}

/** Three independent trust signals — never merged into one score. */
export function TrustSignals({ report, reviews, condition }: { report: InspectionReport | null; reviews: ReviewSummary; condition?: string }) {
  const s = reportScore(report);
  return (
    <div className="grid grid-cols-1 divide-y divide-line border border-line bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      <div className="p-4">
        <p className="eyebrow flex items-center gap-1.5 text-stone"><ClipboardCheck className="h-3.5 w-3.5" /> Platform inspection</p>
        {s != null ? (
          <p className="mt-2 flex items-baseline gap-2"><span className="display text-3xl text-forest">{s.toFixed(2)}</span><span className="text-xs text-stone">/ 5 · {scoreLabel(s)}</span></p>
        ) : (
          <p className="mt-2 text-sm text-stone">Not inspected yet</p>
        )}
      </div>
      <div className="p-4">
        <p className="eyebrow flex items-center gap-1.5 text-stone"><MessageSquareQuote className="h-3.5 w-3.5" /> Student reviews</p>
        {reviews.count && reviews.average != null ? (
          <p className="mt-2 flex items-center gap-2"><Stars value={reviews.average} /><span className="text-sm">{reviews.average.toFixed(1)} <span className="text-stone">({reviews.count})</span></span></p>
        ) : (
          <p className="mt-2 text-sm text-stone">No reviews yet</p>
        )}
      </div>
      <div className="p-4">
        <p className="eyebrow flex items-center gap-1.5 text-stone"><Tag className="h-3.5 w-3.5" /> {condition ? "Seller-stated condition" : "Listing details"}</p>
        <p className="mt-2 text-sm font-medium">{condition ?? "Provided by the owner"}</p>
      </div>
    </div>
  );
}

export function InspectionReportPanel({ report }: { report: InspectionReport | null }) {
  const s = reportScore(report);
  if (!report || s == null) {
    return (
      <div className="border border-dashed border-line bg-white p-6">
        <p className="eyebrow text-stone">Inspection report</p>
        <p className="mt-2 text-sm text-stone">
          This listing has not been inspected by NUSTStore. Details are provided by the owner. Inspection badges appear only after a recorded, approved inspection.
        </p>
      </div>
    );
  }
  const tpl = TEMPLATES[report.templateKey];
  return (
    <div className="border border-line bg-white" id="inspection">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-sage-mist/60 p-6">
        <div>
          <p className="eyebrow flex items-center gap-2 text-forest"><ShieldCheck className="h-4 w-4" /> Verified inspection report</p>
          <p className="mt-1 text-xs text-stone">{tpl?.name}</p>
        </div>
        <div className="text-right">
          <p className="display text-5xl text-forest">{s.toFixed(2)}</p>
          <p className="text-xs text-stone">weighted score out of 5 · {scoreLabel(s)}</p>
        </div>
      </div>
      <div className="grid gap-x-10 gap-y-4 p-6 md:grid-cols-2">
        {report.criteria.map((c) => (
          <div key={c.key}>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{c.label} <span className="text-xs text-stone">· {c.weight}%</span></span>
              <span className="tabular-nums text-stone">{c.score}/5</span>
            </div>
            <div className="mt-1.5 h-1.5 bg-sage-mist">
              <div className="h-full bg-forest" style={{ width: `${(c.score / 5) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-4 border-t border-line p-6 text-sm sm:grid-cols-3">
        <p className="flex items-center gap-2 text-stone"><CalendarDays className="h-4 w-4" /> {formatDate(report.inspectedOn)}</p>
        <p className="flex items-center gap-2 text-stone sm:col-span-2"><UserRound className="h-4 w-4" /> {report.inspector}</p>
        <p className="sm:col-span-3 leading-relaxed"><span className="font-semibold">Inspector notes. </span>{report.notes}</p>
        {report.photos.length > 0 && (
          <div className="flex gap-2 sm:col-span-3">
            {report.photos.map((p, i) => <Photo key={i} src={p} alt={`Inspection photo ${i + 1}`} className="h-20 w-20" />)}
          </div>
        )}
      </div>
    </div>
  );
}
