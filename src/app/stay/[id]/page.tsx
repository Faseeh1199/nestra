import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check, X, ShieldCheck } from "lucide-react";
import { getListing, getListings } from "@/lib/data";
import { DetailPage, yesNo } from "@/components/detail";
import { StayInquiry } from "@/components/actions/stay-inquiry";
import { formatDate, formatPKR } from "@/lib/utils";

type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await getListing("stay", (await params).id);
  return { title: l?.title ?? "Stay" };
}

const facilityLabels = { furnished: "Furnished", attachedBath: "Attached bathroom", ac: "Air conditioning", wifi: "Wi-Fi", laundry: "Laundry", mess: "Mess / food", backup: "Electricity backup", security: "Security arrangements" } as const;
const roomLabel = { single: "Single room", shared: "Shared room", private: "Private room", paying_guest: "Paying guest" };

export default async function StayDetail({ params }: P) {
  const l = await getListing("stay", (await params).id);
  if (!l) notFound();
  const related = (await getListings("stay")).filter((x) => x.id !== l.id);
  return (
    <DetailPage
      l={l}
      related={related}
      panelTitle="Send an inquiry"
      panel={<StayInquiry id={l.id} title={l.title} availableFrom={l.availableFrom} />}
      facts={[
        ["Monthly rent", formatPKR(l.monthlyRent)],
        ["Security deposit", formatPKR(l.deposit)],
        ["Hostel for", l.gender === "mixed" ? "Any" : l.gender === "boys" ? "Boys" : "Girls"],
        ["Room type", roomLabel[l.roomType]],
        ["Room capacity", `${l.capacity} ${l.capacity > 1 ? "people" : "person"}`],
        ["Rooms available", l.roomsAvailable],
        ["Available from", formatDate(l.availableFrom)],
        ["Stay length", l.term === "both" ? "Short & long-term" : l.term === "short" ? "Short-term" : "Long-term"],
        ["Distance from NUST", `${l.distanceKm} km`],
        ["Furnished", yesNo(l.facilities.furnished)],
        ["Verification", l.verifiedAt ? `Visited ${formatDate(l.verifiedAt)}` : "Not yet visited"],
      ]}
      extra={
        <>
          <section>
            <h2 className="display text-3xl">Facilities</h2>
            <ul className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              {(Object.keys(facilityLabels) as (keyof typeof facilityLabels)[]).map((k) => (
                <li key={k} className={`flex items-center gap-2 border p-3 ${l.facilities[k] ? "border-forest/30 bg-sage-mist/50" : "border-line text-stone line-through decoration-stone/40"}`}>
                  {l.facilities[k] ? <Check className="h-4 w-4 text-forest" /> : <X className="h-4 w-4" />}{facilityLabels[k]}
                </li>
              ))}
            </ul>
            {l.securityNotes && <p className="mt-4 flex gap-2 text-sm"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" /><span><strong>Security (provider-stated):</strong> {l.securityNotes}</span></p>}
          </section>
          <section>
            <h2 className="display text-3xl">Rules & restrictions</h2>
            <ul className="mt-4 list-inside list-disc space-y-1.5 text-[15px] text-charcoal/85">{l.rules.map((r) => <li key={r}>{r}</li>)}</ul>
          </section>
        </>
      }
    />
  );
}
