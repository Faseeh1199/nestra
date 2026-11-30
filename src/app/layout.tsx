import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { AnnouncementBar } from "@/components/site/announcement";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { DemoBanner } from "@/components/demo-banner";
import { isSupabaseConfigured } from "@/lib/config";
import { getSessionUser } from "@/lib/supabase/server";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--font-cormorant", display: "swap" });
const sans = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  title: { default: "NUSTStore — Live Smart. Share More.", template: "%s · NUSTStore" },
  description: "The campus lifestyle marketplace for NUST students: find a stay, rent, swap, buy & sell, donate and book cleaning — with inspection-backed trust.",
};

export const viewport: Viewport = { themeColor: "#1e3a2f", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const demo = !isSupabaseConfigured();
  const user = demo ? null : await getSessionUser();
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="min-h-screen antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-forest focus:px-4 focus:py-2 focus:text-ivory">Skip to content</a>
        <AnnouncementBar />
        {demo && <DemoBanner compact />}
        <Header signedIn={!!user} demo={demo} />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
