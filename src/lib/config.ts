export const SITE = {
  name: "NUSTStore",
  tagline: "Live Smart. Share More.",
  market: "NUST Islamabad",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_COMMUNITY_URL || "",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "",
};

export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY));
}

/** Accepted e-mail domains. Never hard-coded: must be configured explicitly. */
export function allowedEmailDomains(): string[] {
  return (process.env.NUSTSTORE_ALLOWED_EMAIL_DOMAINS || "")
    .split(",")
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
}

export const POPULAR = ["Girls hostel", "Calculator", "MacBook", "Sneaker", "Engineering", "Fridge", "Study chair", "Winter"];
