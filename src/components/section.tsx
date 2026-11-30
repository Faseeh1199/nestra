import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Listing } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ListingCard } from "./listing-card";

export function SectionHeading({ eyebrow, title, href, linkLabel = "View all", className, intro }: {
  eyebrow?: string; title: string; href?: string; linkLabel?: string; className?: string; intro?: string;
}) {
  return (
    <div className={cn("mb-8 flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow text-brass">{eyebrow}</p>}
        <h2 className="display mt-2 text-4xl md:text-5xl">{title}</h2>
        {intro && <p className="mt-3 text-[15px] leading-relaxed text-stone">{intro}</p>}
      </div>
      {href && (
        <Link href={href} className="group inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-forest">
          <span className="link-underline">{linkLabel}</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

/** Horizontal, swipeable product rail (mobile-first) that becomes a grid on desktop. */
export function ProductRail({ items, showKind = false, emptyHref = "/sell", emptyText = "Nothing listed here yet." }: { items: Listing[]; showKind?: boolean; emptyHref?: string; emptyText?: string }) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-start justify-between gap-4 border border-dashed border-line bg-white/60 p-8 sm:flex-row sm:items-center">
        <div><p className="display text-3xl">{emptyText}</p><p className="mt-1 text-sm text-stone">Be the first — it takes two minutes and every ad is checked before it goes live.</p></div>
        <Link href={emptyHref} className="inline-flex h-11 shrink-0 items-center gap-2 bg-forest px-6 text-[12px] font-semibold uppercase tracking-[0.14em] text-ivory hover:bg-forest-deep">List something <ArrowRight className="h-4 w-4" /></Link>
      </div>
    );
  }
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
      {items.slice(0, 4).map((l) => (
        <div key={l.id} className="w-[62%] shrink-0 snap-start sm:w-[40%] md:w-auto">
          <ListingCard l={l} showKind={showKind} />
        </div>
      ))}
    </div>
  );
}

export function Container({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10", className)}>{children}</div>;
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center border border-dashed border-line bg-white px-6 py-16 text-center">
      <p className="display text-3xl">{title}</p>
      <p className="mt-2 max-w-md text-sm text-stone">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
