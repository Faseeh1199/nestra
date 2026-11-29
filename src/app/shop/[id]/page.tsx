import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getListing, getListings } from "@/lib/data";
import { DetailPage } from "@/components/detail";
import { PurchasePanel } from "@/components/actions/purchase-panel";
import { CONDITION_LABEL } from "@/lib/types";
import { formatDate, formatPKR } from "@/lib/utils";

type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await getListing("sale", (await params).id);
  return { title: l?.title ?? "Item" };
}

export default async function ShopDetail({ params }: P) {
  const l = await getListing("sale", (await params).id);
  if (!l) notFound();
  const related = (await getListings("sale", { category: l.category })).filter((x) => x.id !== l.id);
  const fallback = related.length ? related : (await getListings("sale")).filter((x) => x.id !== l.id);
  return (
    <DetailPage
      l={l} related={fallback} panelTitle={l.negotiable ? "Buy or make an offer" : "Request to buy"}
      panel={<PurchasePanel id={l.id} title={l.title} price={l.price} negotiable={l.negotiable} />}
      facts={[
        ["Asking price", formatPKR(l.price)],
        ["Original price", l.originalPrice ? formatPKR(l.originalPrice) : "Not stated"],
        ["Price", l.negotiable ? "Negotiable" : "Fixed"],
        ["Condition (seller-stated)", CONDITION_LABEL[l.condition]],
        ["Purchased", l.purchaseDate ? formatDate(l.purchaseDate, { month: "short", year: "numeric" }) : "Not stated"],
        ["Pickup", l.location],
      ]}
    />
  );
}
