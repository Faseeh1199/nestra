import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeftRight } from "lucide-react";
import { getListing, getListings } from "@/lib/data";
import { DetailPage } from "@/components/detail";
import { SwapPropose } from "@/components/actions/swap-propose";
import { CONDITION_LABEL } from "@/lib/types";
import { formatPKR } from "@/lib/utils";

type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await getListing("swap", (await params).id);
  return { title: l ? `Swap: ${l.title}` : "Swap" };
}

export default async function SwapDetail({ params }: P) {
  const l = await getListing("swap", (await params).id);
  if (!l) notFound();
  const related = (await getListings("swap")).filter((x) => x.id !== l.id);
  return (
    <DetailPage
      l={l} related={related} panelTitle="Propose an exchange"
      panel={<SwapPropose id={l.id} title={l.title} wants={l.wants} />}
      facts={[
        ["Condition (owner-stated)", CONDITION_LABEL[l.condition]],
        ["Estimated value", l.estimatedValue ? formatPKR(l.estimatedValue) : "Not stated"],
        ["Open to other offers", l.flexible ? "Yes" : "No"],
        ["Location", l.location],
      ]}
      extra={
        <section>
          <h2 className="display text-3xl">Looking for</h2>
          <ul className="mt-4 flex flex-wrap gap-2">{l.wants.map((w) => <li key={w} className="inline-flex items-center gap-2 border border-line bg-white px-3 py-2 text-sm"><ArrowLeftRight className="h-3.5 w-3.5 text-forest" />{w}</li>)}</ul>
          <ol className="mt-6 grid gap-3 text-sm sm:grid-cols-4">
            {["Propose your item", "Owner reviews", "Accept or decline", "Exchange & mark complete"].map((s, i) => (
              <li key={s} className="border-t border-forest pt-2"><span className="display text-xl text-brass">0{i + 1}</span><p>{s}</p></li>
            ))}
          </ol>
        </section>
      }
    />
  );
}
