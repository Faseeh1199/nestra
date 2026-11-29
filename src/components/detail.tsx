import Link from "next/link";
import { BadgeCheck, Flag, MapPin, UserRound } from "lucide-react";
import type { Listing } from "@/lib/types";
import { CONDITION_LABEL } from "@/lib/types";
import { MODULES } from "@/lib/modules";
import { formatDate, formatPKR, timeAgo } from "@/lib/utils";
import { Gallery } from "./gallery";
import { Container, ProductRail, SectionHeading } from "./section";
import { InspectionBadge, InspectionReportPanel, Stars, TrustSignals, VerifiedStayBadge } from "./trust";
import { WishButton } from "./wish-button";
import { priceLine } from "./listing-card";

export function DetailPage({ l, panelTitle, panel, facts, extra, related }: {
  l: Listing; panelTitle: string; panel: React.ReactNode; facts: [string, React.ReactNode][]; extra?: React.ReactNode; related: Listing[];
}) {
  const m = MODULES[l.module];
  const p = priceLine(l);
  const condition = "condition" in l ? CONDITION_LABEL[l.condition] : undefined;
  return (
    <>
      <Container className="pt-6">
        <nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[0.14em] text-stone">
          <Link href="/" className="hover:text-forest">Home</Link> / <Link href={m.path} className="hover:text-forest">{m.label}</Link> /{" "}
          <Link href={`${m.path}?category=${encodeURIComponent(l.category)}`} className="hover:text-forest">{l.category}</Link>
        </nav>
      </Container>
      <Container className="grid gap-10 py-6 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7"><Gallery images={l.images} alt={l.title} kind={l.module} /></div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <div className="flex flex-wrap gap-2">
              {l.module === "stay" && <VerifiedStayBadge verifiedAt={l.verifiedAt} className="border border-forest/20" />}
              <InspectionBadge report={l.inspection} />
            </div>
            <p className="eyebrow mt-4 text-stone">{l.category}</p>
            <h1 className="display mt-2 text-4xl leading-tight md:text-5xl">{l.title}</h1>
            <p className="mt-4 flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-forest">{p.main}</span>
              {p.strike && <span className="text-stone line-through">{p.strike}</span>}
              {p.sub && <span className="text-sm text-stone">{p.sub}</span>}
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-sm text-stone"><MapPin className="h-4 w-4" />{l.location}{l.module === "stay" && ` · ${l.distanceKm} km from NUST`}</p>

            <div className="mt-6"><TrustSignals report={l.inspection} reviews={l.reviews} condition={condition} /></div>

            <div className="mt-6 flex items-center justify-between border border-line bg-white p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-sage-mist text-forest"><UserRound className="h-5 w-5" strokeWidth={1.5} /></span>
                <div>
                  <p className="text-sm font-semibold">{l.owner.name}</p>
                  <p className="text-xs text-stone">
                    {l.owner.studentVerified ? <span className="inline-flex items-center gap-1 text-forest"><BadgeCheck className="h-3.5 w-3.5" />Verified NUST student</span> : l.module === "stay" || l.module === "care" ? "Approved provider" : "Student verification pending"}
                    {l.owner.school && ` · ${l.owner.school}`}
                  </p>
                </div>
              </div>
              <p className="text-right text-[11px] text-stone">Member since<br />{formatDate(l.owner.memberSince, { month: "short", year: "numeric" })}</p>
            </div>

            <div className="mt-8 border-t-2 border-forest pt-6">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="eyebrow text-forest">{panelTitle}</h2>
                <WishButton label entry={{ id: l.id, module: l.module, title: l.title, image: l.images[0], price: p.main, href: `${m.path}/${l.id}` }} />
              </div>
              {panel}
            </div>
          </div>
        </div>
      </Container>

      <Container className="grid gap-12 py-12 lg:grid-cols-12 lg:gap-14">
        <div className="space-y-12 lg:col-span-7">
          <section>
            <h2 className="display text-3xl">Description</h2>
            <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-charcoal/85">{l.description}</p>
            <p className="mt-4 text-xs text-stone">Listed {timeAgo(l.createdAt)} · Ref {l.id.slice(0, 18)}</p>
          </section>
          {extra}
          <section>
            <h2 className="display mb-4 text-3xl">Inspection report</h2>
            <InspectionReportPanel report={l.inspection} />
          </section>
          <section>
            <h2 className="display text-3xl">Student reviews</h2>
            {l.reviews.count && l.reviews.average != null ? (
              <>
                <p className="mt-3 flex items-center gap-3"><Stars value={l.reviews.average} size={16} /><span className="text-sm">{l.reviews.average.toFixed(1)} from {l.reviews.count} reviews</span></p>
                <p className="mt-1 text-[11px] text-stone">Reviews come from students who completed a transaction and are separate from the inspection score.</p>
                <ul className="mt-6 divide-y divide-line border-y border-line">
                  {(l.reviews.items ?? []).map((r) => (
                    <li key={r.author + r.date} className="py-4">
                      <div className="flex items-center justify-between"><p className="text-sm font-semibold">{r.author}</p><p className="text-xs text-stone">{formatDate(r.date)}</p></div>
                      <Stars value={r.rating} size={12} className="mt-1" />
                      <p className="mt-2 text-sm text-charcoal/85">{r.body}</p>
                    </li>
                  ))}
                </ul>
              </>
            ) : <p className="mt-3 text-sm text-stone">No reviews yet. Reviews can be left after a completed transaction.</p>}
          </section>
        </div>
        <aside className="lg:col-span-5">
          <h2 className="display text-3xl">Details</h2>
          <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-3"><dt className="text-stone">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
            ))}
          </dl>
          <Link href={`/support?report=${l.id}`} className="mt-6 inline-flex items-center gap-2 text-xs text-stone hover:text-clay"><Flag className="h-3.5 w-3.5" /> Report this listing</Link>
        </aside>
      </Container>

      {related.length > 0 && (
        <section className="border-t border-line bg-ivory py-16">
          <Container>
            <SectionHeading eyebrow="You may also like" title={`More in ${m.label}`} href={m.path} />
            <ProductRail items={related} />
          </Container>
        </section>
      )}
    </>
  );
}

export const yesNo = (b: boolean) => (b ? "Yes" : "No");
export { formatPKR };
