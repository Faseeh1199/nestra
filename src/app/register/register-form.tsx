"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction, type ActionResult } from "@/app/actions";
import { FieldError, Result, Submit } from "@/components/actions/shared";

export function RegisterForm({ schools }: { schools: string[] }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(registerAction, null);
  if (state?.ok) return <div className="mt-8"><Result r={state} /></div>;
  const f = (name: string) => ({ id: name, name, "aria-invalid": !!state?.fieldErrors?.[name], "aria-describedby": state?.fieldErrors?.[name] ? `${name}-error` : undefined });
  return (
    <form action={action} className="mt-8 grid gap-5 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2"><label className="label" htmlFor="full_name">Full name</label><input {...f("full_name")} className="field" autoComplete="name" /><FieldError r={state} name="full_name" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="email">NUST e-mail address</label><input {...f("email")} type="email" className="field" autoComplete="email" /><FieldError r={state} name="email" /></div>
      <div><label className="label" htmlFor="registration_number">Registration number</label><input {...f("registration_number")} className="field" /><FieldError r={state} name="registration_number" /></div>
      <div>
        <label className="label" htmlFor="school">School / department</label>
        <select {...f("school")} className="field" defaultValue=""><option value="" disabled>Choose…</option>{schools.map((s) => <option key={s}>{s}</option>)}</select>
        <FieldError r={state} name="school" />
      </div>
      <div><label className="label" htmlFor="hostel">Hostel / residence</label><input {...f("hostel")} className="field" placeholder="e.g. Fatima Hostel, day scholar" /></div>
      <div><label className="label" htmlFor="contact_number">Contact number</label><input {...f("contact_number")} type="tel" className="field" placeholder="03XXXXXXXXX" autoComplete="tel" /><FieldError r={state} name="contact_number" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="password">Password</label><input {...f("password")} type="password" className="field" autoComplete="new-password" /><FieldError r={state} name="password" />
        <p className="mt-1 text-[11px] text-stone">At least 8 characters, including a letter and a number.</p></div>
      <p className="text-[11px] leading-relaxed text-stone sm:col-span-2">Your phone number is never shown publicly. By registering you agree to the <Link href="/policies/terms" className="underline">Terms</Link> and <Link href="/policies/community" className="underline">Community guidelines</Link>.</p>
      <div className="sm:col-span-2"><Result r={state} /></div>
      <div className="sm:col-span-2"><Submit pending={pending}>Create account</Submit></div>
      <p className="text-sm text-stone sm:col-span-2">Already registered? <Link href="/login" className="font-semibold text-forest underline underline-offset-4">Sign in</Link></p>
    </form>
  );
}
