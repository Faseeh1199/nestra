import { Plus } from "lucide-react";

export const FAQS = [
  { q: "Who can join NUSTStore?", a: "NUSTStore is currently open to NUST students. You register with your NUST e-mail address and registration number, and verify your e-mail before you can list or request anything." },
  { q: "What does the green “Inspected” badge mean?", a: "It appears only when a NUSTStore inspector has physically assessed the item, room or service against a category-specific checklist and the report has been approved. Seller descriptions and student reviews are shown separately and never merged into the inspection score." },
  { q: "How do payments work?", a: "For now, payments are arranged directly between students after a request is accepted — NUSTStore doesn't process card or wallet payments. For managed rentals, the NUSTStore desk can hold the deposit and check the item at return." },
  { q: "When is my phone number shared?", a: "Never on a public listing. Contact details are revealed only to the other party once a rental, purchase, swap, donation or stay inquiry has been accepted." },
  { q: "Are accommodation listings verified?", a: "Providers must be approved before listing. A “Verified visit” label is shown only after our team has visited the property and recorded the visit. Unvisited listings are clearly shown without the label." },
  { q: "What if something goes wrong?", a: "Every request has a status trail. You can open a dispute from your dashboard; the NUSTStore team reviews it, contacts both parties and records the resolution." },
];

export function Faq() {
  return (
    <div className="divide-y divide-line border-y border-line">
      {FAQS.map((f) => (
        <details key={f.q} className="group py-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[17px] font-medium">
            {f.q}
            <Plus className="h-5 w-5 shrink-0 text-forest transition-transform duration-300 group-open:rotate-45" strokeWidth={1.5} />
          </summary>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-stone">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
