"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type ActionResult } from "@/app/actions";
import { Result, Submit } from "@/components/actions/shared";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(loginAction, null);
  return (
    <form action={action} className="mt-8 space-y-4">
      <input type="hidden" name="next" value={next} />
      <div><label className="label" htmlFor="email">NUST e-mail</label><input id="email" name="email" type="email" autoComplete="email" className="field" required /></div>
      <div><div className="flex justify-between"><label className="label" htmlFor="password">Password</label><Link href="/forgot-password" className="text-xs text-forest underline underline-offset-4">Forgot password?</Link></div><input id="password" name="password" type="password" autoComplete="current-password" className="field" required /></div>
      <Result r={state} />
      <Submit pending={pending}>Sign in</Submit>
      {state?.demo && <Link href="/dashboard" className="block text-center text-[12px] font-semibold uppercase tracking-[0.14em] text-forest underline underline-offset-4">Open dashboard preview</Link>}
    </form>
  );
}
