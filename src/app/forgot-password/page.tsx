"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPasswordAction, type ActionResult } from "@/app/actions";
import { FieldError, Result, Submit } from "@/components/actions/shared";

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(forgotPasswordAction, null);
  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <p className="eyebrow text-brass">Account</p>
      <h1 className="display mt-2 text-5xl">Forgot your password?</h1>
      <p className="mt-2 text-sm text-stone">Enter your e-mail and we&rsquo;ll send you a link to set a new one.</p>
      {state?.ok ? <div className="mt-8 border border-forest/30 bg-sage-mist p-4 text-sm">{state.message}</div> : (
        <form action={action} className="mt-8 space-y-4">
          <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" className="field" required /><FieldError r={state} name="email" /></div>
          <Result r={state} />
          <Submit pending={pending}>Send reset link</Submit>
        </form>
      )}
      <p className="mt-8 text-sm"><Link href="/login" className="text-forest underline underline-offset-4">Back to sign in</Link></p>
    </div>
  );
}
