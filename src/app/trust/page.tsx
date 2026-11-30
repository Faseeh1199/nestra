import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardCheck, MessageSquareQuote, Tag, ShieldCheck } from "lucide-react";
import { TEMPLATES } from "@/lib/inspection";
import { Container } from "@/components/section";
import { Photo } from "@/components/photo";
import { img } from "@/lib/img";

export const metadata: Metadata = { title: "Inspection & trust" };

export default function TrustPage() {
  return (
    <>
      <section className="relative h-[52vh] min-h-[380px]">
        <Photo src={img("photo-1581578731548-c64695cc6952", 2000)} alt="Inspector examining an item" kind="care" priority className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-deep/90 to-forest-deep/30" />
        <Container className="relative flex h-full flex-col justify-end pb-12 text-ivory">
          <p className="eyebrow text-sand">The NUSTStore standard</p>
          <h1 className="display mt-3 max-w-3xl text-5xl md:text-7xl">Trust you can read, not just a star.</h1>
        </Container>
      </section>
      <Container className="py-16">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { I: ClipboardCheck, t: "Platform inspection", b: "A NUSTStore inspector physically assesses the item, room or service using a category-specific checklist. A weighted score and badge appear only after the report is approved." },
            { I: MessageSquareQuote, t: "Student reviews", b: "Ratings from students who completed a transaction. Shown separately — they never change the inspection score." },
            { I: Tag, t: "Seller-stated condition", b: "What the owner says about their item. Always labelled as seller-provided so you know whose claim it is." },
          ].map(({ I, t, b }) => (
            <div key={t} className="border border-line bg-white p-6"><I className="h-6 w-6 text-forest" strokeWidth={1.5} /><p className="display mt-4 text-3xl">{t}</p><p className="mt-2 text-sm leading-relaxed text-stone">{b}</p></div>
          ))}
        </div>

        <h2 className="display mt-20 text-4xl">Category-specific templates</h2>
        <p className="mt-2 max-w-2xl text-sm text-stone">We don&rsquo;t grade a hostel room on “authenticity” or a sneaker clean on “electrical safety”. Each category has its own criteria and weights, which administrators can tune.</p>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {Object.values(TEMPLATES).map((t) => (
            <div key={t.key} className="border border-line bg-white">
              <div className="border-b border-line bg-sage-mist/60 p-5"><p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-forest" />{t.name}</p><p className="text-xs text-stone">{t.appliesTo}</p></div>
              <table className="w-full text-sm">
                <tbody>
                  {t.criteria.map((c) => (
                    <tr key={c.key} className="border-b border-line last:border-0"><td className="p-3 font-medium">{c.label}<p className="text-xs font-normal text-stone">{c.hint}</p></td><td className="p-3 text-right tabular-nums">{c.weight}%</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>

        <div className="mt-20 grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="display text-4xl">How the score is calculated</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-stone">Each criterion is rated 1–5. The overall score is the weighted average: the sum of each score multiplied by its weight, divided by the total weight. A laptop scoring 5 on functionality but 2 on safety cannot hide the safety problem — safety carries the heaviest weight for electricals.</p>
          </div>
          <div className="border border-line bg-white p-6">
            <h3 className="eyebrow">Accommodation verification</h3>
            <p className="mt-3 text-sm leading-relaxed text-stone">Providers are approved before listing. The <strong>Verified visit</strong> label is recorded only by staff after an on-site visit; listings without it are shown plainly. We never describe a property as “safe” — we report what our inspector observed and when.</p>
            <Link href="/stay?verified=1" className="mt-4 inline-block text-[12px] font-semibold uppercase tracking-[0.14em] text-forest underline underline-offset-4">Browse visited stays</Link>
          </div>
        </div>
      </Container>
    </>
  );
}
