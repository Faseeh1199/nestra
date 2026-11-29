import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getListing, getListings } from "@/lib/data";
import { DetailPage } from "@/components/detail";
import { DonationRequest } from "@/components/actions/donation-request";
import { CONDITION_LABEL } from "@/lib/types";

type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await getListing("donate", (await params).id);
  return { title: l ? `Free: ${l.title}` : "Donation" };
}

export default async function DonateDetail({ params }: P) {
  const l = await getListing("donate", (await params).id);
  if (!l) notFound();
  const related = (await getListings("donate")).filter((x) => x.id !== l.id);
  return (
    <DetailPage
      l={l} related={related} panelTitle={l.completedAt ? "Already given away" : "Request this item"}
      panel={l.completedAt ? <p className="text-sm text-stone">This donation has been completed.</p> : <DonationRequest id={l.id} title={l.title} />}
      facts={[
        ["Price", "Free"],
        ["Condition (donor-stated)", CONDITION_LABEL[l.condition]],
        ["Pickup", l.location],
        ["Availability", l.availability],
        ["Requests so far", l.requests],
      ]}
      extra={
        <section>
          <h2 className="display text-3xl">How donations work</h2>
          <ol className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            {["You request with a short note", "The donor picks one recipient", "Collect & the donor marks it complete"].map((s, i) => (
              <li key={s} className="border-t border-forest pt-2"><span className="display text-xl text-brass">0{i + 1}</span><p>{s}</p></li>
            ))}
          </ol>
        </section>
      }
    />
  );
}
