import type { Metadata } from "next";
import { Photo } from "@/components/photo";
import { img } from "@/lib/img";
import { allowedEmailDomains, isSupabaseConfigured } from "@/lib/config";
import { RegisterForm } from "./register-form";
import { BadgeCheck } from "lucide-react";

export const metadata: Metadata = { title: "Create your account" };

const SCHOOLS = ["SEECS", "SMME", "SCME", "SCEE (NICE / IGIS)", "SNS", "S3H", "NBS", "SADA", "ASAB", "SINES", "NSHS", "NLCS", "CAMP", "Other"];

export default function RegisterPage() {
  const domains = allowedEmailDomains();
  return (
    <div className="grid lg:grid-cols-5">
      <div className="relative hidden lg:col-span-2 lg:block">
        <Photo src={img("photo-1517486808906-6ca8b3f04846", 1400)} alt="Students on campus" kind="stay" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 to-transparent" />
        <div className="absolute bottom-10 left-10 right-10 text-ivory">
          <p className="display text-4xl">A marketplace you can trust — because everyone&rsquo;s a verified NUSTian.</p>
          <ul className="mt-6 space-y-2 text-sm text-ivory/85">
            {["E-mail verification on sign-up", "Phone numbers private until you accept a request", "Admin-approved providers and inspectors"].map((t) => <li key={t} className="flex gap-2"><BadgeCheck className="h-4 w-4" />{t}</li>)}
          </ul>
        </div>
      </div>
      <div className="px-4 py-14 sm:px-10 lg:col-span-3">
        <div className="mx-auto max-w-xl">
          <p className="eyebrow text-brass">Join NUSTStore</p>
          <h1 className="display mt-2 text-5xl">Create your student account</h1>
          <p className="mt-2 text-sm text-stone">
            {domains.length
              ? <>Register with your NUST e-mail ({domains.map((d) => "@" + d).join(", ")}).</>
              : <>Register with your official NUST e-mail address.{isSupabaseConfigured() && " Registration opens once accepted domains are configured."}</>}
          </p>
          <RegisterForm schools={SCHOOLS} />
        </div>
      </div>
    </div>
  );
}
