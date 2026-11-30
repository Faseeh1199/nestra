import type { Metadata } from "next";
import { Container } from "@/components/section";
import { SITE } from "@/lib/config";
import { SupportForm } from "./support-form";
import type { SP } from "@/lib/params";

export const metadata: Metadata = { title: "Help & support" };

export default async function SupportPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const topic = String(sp.topic ?? (sp.report ? "report" : "general"));
  return (
    <Container className="grid gap-12 py-16 lg:grid-cols-2">
      <div>
        <p className="eyebrow text-brass">Help & support</p>
        <h1 className="display mt-2 text-5xl">How can we help?</h1>
        <ul className="mt-8 space-y-4 text-sm">
          <li><strong>Problem with a request?</strong> Open a dispute from the request in your dashboard so both sides and the timeline are attached.</li>
          <li><strong>Become a provider.</strong> Accommodation and cleaning providers are approved by our team before listing.</li>
          <li><strong>Report a listing.</strong> Tell us what&rsquo;s wrong and we&rsquo;ll review it.</li>
          {SITE.whatsapp && <li><a href={SITE.whatsapp} className="font-semibold text-forest underline" target="_blank" rel="noreferrer">Join the NUSTStore WhatsApp community</a></li>}
        </ul>
      </div>
      <SupportForm topic={topic} listing={sp.report ? String(sp.report) : undefined} email={SITE.supportEmail} />
    </Container>
  );
}
