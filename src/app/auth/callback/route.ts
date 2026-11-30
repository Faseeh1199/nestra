import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";

/** Handles e-mail verification and password-reset links from Supabase. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next");
  const sb = await getSupabase();
  if (code && sb) {
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL("/login?error=link", url.origin));
  }
  const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard?welcome=1";
  return NextResponse.redirect(new URL(dest, url.origin));
}
