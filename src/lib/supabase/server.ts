import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/config";

export async function getSupabase() {
  if (!isSupabaseConfigured()) return null;
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* called from a Server Component – middleware refreshes the session */
        }
      },
    },
  });
}

export async function getSessionUser() {
  const sb = await getSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const [{ data: profile }, { data: roles }] = await Promise.all([
    sb.from("profiles").select("*").eq("id", data.user.id).maybeSingle(),
    sb.from("user_roles").select("role").eq("user_id", data.user.id),
  ]);
  return { id: data.user.id, email: data.user.email!, profile, roles: (roles ?? []).map((r) => r.role as string) };
}
