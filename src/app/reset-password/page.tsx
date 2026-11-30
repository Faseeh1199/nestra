"use client";

import { useActionState } from "react";
import { resetPasswordAction, type ActionResult } from "@/app/actions";
import { FieldError, Result, Submit } from "@/components/actions/shared";

export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(resetPasswordAction, null);
  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <p className="eyebrow text-brass">Account</p>
      <h1 className="display mt-2 text-5xl">Set a new password</h1>
      <form action={action} className="mt-8 space-y-4">
        <div><label className="label" htmlFor="password">New password</label><input id="password" name="password" type="password" autoComplete="new-password" className="field" required /><FieldError r={state} name="password" /></div>
        <div><label className="label" htmlFor="confirm">Confirm password</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" className="field" required /><FieldError r={state} name="confirm" /></div>
        <Result r={state} />
        <Submit pending={pending}>Save password</Submit>
      </form>
    </div>
  );
}
