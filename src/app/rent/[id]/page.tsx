import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getListing, getListings } from "@/lib/data";
import { DetailPage, yesNo } from "@/components/detail";
import { RentalBooking } from "@/components/actions/rental-booking";
import { CONDITION_LABEL } from "@/lib/types";
import { formatPKR } from "@/lib/utils";

type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await getListing("rent", (await params).id);
  return { title: l ? `Rent ${l.title}` : "Rental" };
}

export default async function RentDetail({ params }: P) {
  const l = await getListing("rent", (await params).id);
  if (!l) notFound();
  const related = (await getListings("rent")).filter((x) => x.id !== l.id);
  return (
    <DetailPage
      l={l} related={related} panelTitle="Choose your dates"
      panel={<RentalBooking id={l.id} title={l.title} rates={l.rates} deposit={l.deposit} booked={l.booked} managed={l.managed} />}
      facts={[
        ["Daily rate", l.rates.day != null ? formatPKR(l.rates.day) : "—"],
        ["Weekly rate", l.rates.week != null ? formatPKR(l.rates.week) : "—"],
        ["Monthly rate", l.rates.month != null ? formatPKR(l.rates.month) : "—"],
        ["Security deposit", formatPKR(l.deposit)],
        ["Condition (owner-stated)", CONDITION_LABEL[l.condition]],
        ["Pickup", l.location],
        ["Managed by NUSTStore", yesNo(l.managed)],
      ]}
      extra={<section><h2 className="display text-3xl">Rental instructions</h2><p className="mt-4 text-[15px] text-charcoal/85">{l.instructions}</p></section>}
    />
  );
}
