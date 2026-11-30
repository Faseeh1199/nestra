import { notFound } from "next/navigation";
import { Container } from "@/components/section";

const POLICIES: Record<string, { title: string; body: string[] }> = {
  terms: { title: "Terms of use", body: [
    "NUSTStore is a student-run marketplace platform for NUST students. It is not an official service of NUST.",
    "Transactions are agreements between students. NUSTStore does not currently process payments; any payment is arranged directly between the parties, or via the NUSTStore desk for managed rentals.",
    "You must list items honestly, keep your account details accurate and comply with university rules and Pakistani law.",
    "We may remove listings or suspend accounts that breach these terms or our community guidelines.",
    "Draft policy — to be reviewed before public launch.",
  ] },
  privacy: { title: "Privacy policy", body: [
    "We collect your name, NUST e-mail, registration number, school, hostel and contact number to verify you and operate the marketplace.",
    "Your contact number is never shown on listings. It is shared only with the other party once a request has been accepted.",
    "Photos you upload for listings are public; photos uploaded with cleaning bookings are private to you, the provider and administrators.",
    "Draft policy — to be reviewed before public launch.",
  ] },
  community: { title: "Community guidelines", body: [
    "Be honest about condition. Describe wear, defects and missing parts.",
    "Respond to requests promptly and cancel if an item is no longer available.",
    "Meet in public campus locations. Never pay a deposit for accommodation before visiting.",
    "Respectful communication only. Harassment leads to removal.",
  ] },
  prohibited: { title: "Prohibited items", body: [
    "Weapons, drugs, alcohol, tobacco and vaping products, counterfeit goods, stolen property, academic dishonesty services (e.g. assignment writing), prescription medicines, and anything prohibited by NUST or Pakistani law.",
  ] },
};

export function generateStaticParams() { return Object.keys(POLICIES).map((slug) => ({ slug })); }

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = POLICIES[(await params).slug];
  if (!p) notFound();
  return (
    <Container className="max-w-3xl py-16">
      <p className="eyebrow text-brass">Policies</p>
      <h1 className="display mt-2 text-5xl">{p.title}</h1>
      <div className="mt-8 space-y-4 text-[15px] leading-relaxed text-charcoal/85">{p.body.map((b) => <p key={b}>{b}</p>)}</div>
    </Container>
  );
}
