import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getListing, getListings } from "@/lib/data";
import { DetailPage } from "@/components/detail";
import { CareBooking } from "@/components/actions/care-booking";
import { BeforeAfter } from "@/components/before-after";
import { formatPKR } from "@/lib/utils";

type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await getListing("care", (await params).id);
  return { title: l?.title ?? "Service" };
}

export default async function CareDetail({ params }: P) {
  const l = await getListing("care", (await params).id);
  if (!l) notFound(); // includes specialist services without a qualified provider
  const related = (await getListings("care")).filter((x) => x.id !== l.id);
  return (
    <DetailPage
      l={l} related={related} panelTitle="Book this service"
      panel={<CareBooking id={l.id} title={l.title} price={l.price} />}
      facts={[
        ["Starting price", formatPKR(l.price)],
        ["Estimated duration", l.duration],
        ["Service provider", l.provider],
        ["Availability", l.availability],
        ["Service location", l.location],
        ...(l.requiresSpecialist ? [["Specialist", l.specialistQualified ? "Qualified technician confirmed" : "Not available"] as [string, string]] : []),
      ]}
      extra={l.before && l.after ? (
        <section>
          <h2 className="display text-3xl">Before & after</h2>
          <p className="mt-1 text-xs text-stone">Example result supplied by the provider.</p>
          <div className="mt-4 max-w-xl"><BeforeAfter before={l.before} after={l.after} alt={l.title} /></div>
        </section>
      ) : null}
    />
  );
}
