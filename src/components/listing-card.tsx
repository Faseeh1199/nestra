import Link from "next/link";
import { BadgeCheck, MapPin, Repeat2, Clock } from "lucide-react";
import type { Listing } from "@/lib/types";
import { CONDITION_LABEL } from "@/lib/types";
import { hrefFor } from "@/lib/modules";
import { formatPKR } from "@/lib/utils";
import { Photo } from "./photo";
import { WishButton } from "./wish-button";
import { InspectionBadge, Stars, VerifiedStayBadge } from "./trust";

export function priceLine(l: Listing): { main: string; sub?: string; strike?: string } {
  switch (l.module) {
    case "stay": return { main: formatPKR(l.monthlyRent), sub: "/ month" };
    case "rent": {
      if (l.rates.day != null) return { main: formatPKR(l.rates.day), sub: "/ day" };
      if (l.rates.week != null) return { main: formatPKR(l.rates.week), sub: "/ week" };
      return { main: formatPKR(l.rates.month), sub: "/ month" };
    }
    case "sale": return { main: formatPKR(l.price), strike: l.originalPrice ? formatPKR(l.originalPrice) : undefined, sub: l.negotiable ? "Negotiable" : undefined };
    case "swap": return { main: "Swap", sub: l.estimatedValue ? `≈ ${formatPKR(l.estimatedValue)}` : undefined };
    case "donate": return { main: "Free" };
    case "care": return { main: `From ${formatPKR(l.price)}` };
  }
}

const kindLabel = { stay: "Stay", rent: "For rent", swap: "Swap", sale: "For sale", donate: "Free", care: "Service" } as const;

export function ListingCard({ l, showKind = false, priority = false }: { l: Listing; showKind?: boolean; priority?: boolean }) {
  const href = hrefFor(l.module, l.id);
  const p = priceLine(l);
  const condition = "condition" in l ? CONDITION_LABEL[l.condition] : null;
  return (
    <article className="group relative flex flex-col">
      <Link href={href} className="block" aria-label={l.title}>
        <div className="relative">
          <Photo src={l.images[0]} alt={l.title} kind={l.module} priority={priority} className="aspect-[4/5] w-full" />
          {l.images[1] && (
            <Photo src={l.images[1]} alt="" kind={l.module} className="!absolute inset-0 aspect-[4/5] w-full opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
          )}
          <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
            {showKind && <span className="bg-paper/95 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]">{kindLabel[l.module]}</span>}
            {l.module === "stay" && <VerifiedStayBadge verifiedAt={l.verifiedAt} />}
            <InspectionBadge report={l.inspection} />
          </div>
        </div>
      </Link>
      <WishButton
        className="absolute right-2 top-2"
        entry={{ id: l.id, module: l.module, title: l.title, image: l.images[0], price: `${p.main}${p.sub && !p.sub.startsWith("Neg") ? " " + p.sub : ""}`, href }}
      />
      <div className="mt-3 flex flex-1 flex-col">
        <p className="eyebrow text-[10px] text-stone">{l.category}</p>
        <Link href={href} className="mt-1 line-clamp-2 text-[15px] font-medium leading-snug hover:underline underline-offset-4">{l.title}</Link>
        <p className="mt-1.5 flex items-baseline gap-2 text-[15px]">
          <span className="font-semibold text-forest">{p.main}</span>
          {p.strike && <span className="text-xs text-stone line-through">{p.strike}</span>}
          {p.sub && <span className="text-xs text-stone">{p.sub}</span>}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone">
          {l.module === "stay" ? (
            <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{l.distanceKm} km from NUST</span>
          ) : (
            <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{l.location}</span>
          )}
          {condition && <span>{condition}</span>}
          {l.module === "care" && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{l.duration}</span>}
          {l.module === "swap" && l.wants[0] && <span className="inline-flex items-center gap-1"><Repeat2 className="h-3 w-3" />Wants: {l.wants[0]}</span>}
        </div>
        <div className="mt-2 flex items-center gap-3 text-xs">
          {l.owner.studentVerified && (
            <span className="inline-flex items-center gap-1 text-forest"><BadgeCheck className="h-3.5 w-3.5" /> Verified student</span>
          )}
          {l.reviews.count > 0 && l.reviews.average != null && (
            <span className="inline-flex items-center gap-1 text-stone"><Stars value={l.reviews.average} size={11} /> ({l.reviews.count})</span>
          )}
        </div>
      </div>
    </article>
  );
}

export function CardGridSkeleton({ n = 8 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i}>
          <div className="skeleton aspect-[4/5]" />
          <div className="skeleton mt-3 h-3 w-1/3" />
          <div className="skeleton mt-2 h-4 w-3/4" />
          <div className="skeleton mt-2 h-4 w-1/4" />
        </div>
      ))}
    </div>
  );
}
