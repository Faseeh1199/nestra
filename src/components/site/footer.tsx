import Link from "next/link";
import { MessageCircle, Mail, MapPin } from "lucide-react";
import { MODULES, MODULE_ORDER } from "@/lib/modules";
import { SITE } from "@/lib/config";

export function Footer() {
  return (
    <footer className="mt-24 bg-forest-deep text-ivory/80">
      <div className="border-b border-ivory/10">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-14 sm:px-6 md:grid-cols-2 lg:px-10">
          <div>
            <p className="display text-4xl text-ivory md:text-5xl">Join the campus circle.</p>
            <p className="mt-3 max-w-md text-sm">New stays, rental drops and free finds — curated for NUST, once a week.</p>
          </div>
          <form action="/register" className="flex items-end gap-0 self-end">
            <label className="sr-only" htmlFor="news-email">E-mail</label>
            <input id="news-email" name="email" type="email" placeholder="Your NUST e-mail" className="h-12 w-full border border-ivory/30 bg-transparent px-4 text-sm text-ivory outline-none placeholder:text-ivory/40 focus:border-ivory" />
            <button className="h-12 shrink-0 bg-ivory px-6 text-[12px] font-semibold uppercase tracking-[0.14em] text-forest hover:bg-white">Sign up</button>
          </form>
        </div>
      </div>
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-5 lg:px-10">
        <div className="lg:col-span-2">
          <p className="display text-3xl tracking-[0.04em] text-ivory"><span className="font-semibold">NUST</span><em className="font-normal">Store</em></p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-ivory/60">{SITE.tagline}</p>
          <p className="mt-5 max-w-sm text-sm leading-relaxed">
            A campus lifestyle marketplace for NUST students — stays, rentals, swaps, pre-owned finds, donations and care services, under one trusted roof.
          </p>
          <ul className="mt-6 space-y-2 text-sm">
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4" /> Serving NUST H-12, Islamabad</li>
            {SITE.supportEmail ? (
              <li className="flex items-center gap-2"><Mail className="h-4 w-4" /><a className="hover:text-ivory" href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a></li>
            ) : (
              <li className="flex items-center gap-2"><Mail className="h-4 w-4" /><Link className="hover:text-ivory" href="/support">Contact support</Link></li>
            )}
          </ul>
          <div className="mt-6 flex gap-3">
            {["IG", "FB", "IN"].map((t) => (
              <span key={t} className="grid h-9 w-9 place-items-center border border-ivory/20 text-[10px] font-bold tracking-wider text-ivory/60" title="Social profile coming soon">{t}</span>
            ))}
            {SITE.whatsapp && (
              <a href={SITE.whatsapp} target="_blank" rel="noreferrer" className="grid h-9 w-9 place-items-center border border-ivory/20 hover:bg-ivory hover:text-forest" aria-label="WhatsApp community"><MessageCircle className="h-4 w-4" /></a>
            )}
          </div>
        </div>
        <div>
          <p className="eyebrow text-ivory">Explore</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {MODULE_ORDER.map((k) => <li key={k}><Link className="hover:text-ivory" href={MODULES[k].path}>{MODULES[k].banner}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="eyebrow text-ivory">NUSTStore</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-ivory" href="/how-it-works">How it works</Link></li>
            <li><Link className="hover:text-ivory" href="/trust">Inspection & trust</Link></li>
            <li><Link className="hover:text-ivory" href="/sell">List an item</Link></li>
            <li><Link className="hover:text-ivory" href="/dashboard">My account</Link></li>
            <li><Link className="hover:text-ivory" href="/#faq">FAQs</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-ivory">Policies & support</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="hover:text-ivory" href="/policies/terms">Terms of use</Link></li>
            <li><Link className="hover:text-ivory" href="/policies/privacy">Privacy policy</Link></li>
            <li><Link className="hover:text-ivory" href="/policies/community">Community guidelines</Link></li>
            <li><Link className="hover:text-ivory" href="/policies/prohibited">Prohibited items</Link></li>
            <li><Link className="hover:text-ivory" href="/support">Help & disputes</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-ivory/50 sm:px-6 lg:px-10">
          <p>© {new Date().getFullYear()} NUSTStore. Built for NUST students. Not an official NUST service.</p>
          <p>All prices in Pakistani Rupees (PKR). Payments are coordinated between students — NUSTStore does not process payments.</p>
        </div>
      </div>
    </footer>
  );
}
