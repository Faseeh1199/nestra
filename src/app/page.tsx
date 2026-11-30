import Link from "next/link";
import { ArrowRight, ShieldCheck, Search, MessageSquare, Handshake, Star, Leaf, Users, PackageCheck, ClipboardCheck, Recycle } from "lucide-react";
import { getHomeData, getDonationImpact, dataSource, demoReviews } from "@/lib/data";
import { MODULES, MODULE_ORDER, hrefFor } from "@/lib/modules";
import { img } from "@/lib/img";
import { Container, ProductRail, SectionHeading } from "@/components/section";
import { Photo } from "@/components/photo";
import { Button } from "@/components/ui/button";
import { BeforeAfter } from "@/components/before-after";
import { Faq } from "@/components/faq";
import { InspectionBadge, Stars } from "@/components/trust";
import { reportScore } from "@/lib/inspection";
import { formatPKR } from "@/lib/utils";

export const revalidate = 300;

export default async function Home() {
  const d = await getHomeData();
  const impact = await getDonationImpact();
  const demo = dataSource() === "demo";
  const activeCount = d.stays.length + d.rentals.length + d.swaps.length + d.sales.length + d.donations.length + d.services.length;

  return (
    <>
      {/* ------------------------------------------------ HERO */}
      <section className="relative">
        <div className="grid lg:grid-cols-12">
          <div className="relative min-h-[78vh] lg:col-span-8 lg:min-h-[86vh]">
            <Photo src={img("photo-1522202176988-66273c2fd55f", 2000)} alt="Students studying together in a bright shared space" kind="stay" priority className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:p-14">
              <p className="eyebrow animate-fade-up text-ivory/80">NUST Islamabad · Campus living, curated</p>
              <h1 className="display mt-4 max-w-3xl animate-fade-up text-[44px] text-ivory [animation-delay:80ms] sm:text-6xl lg:text-[84px]">
                Everything Campus Living Needs. <em className="font-normal">All in One Place.</em>
              </h1>
              <p className="mt-5 max-w-xl animate-fade-up text-[15px] leading-relaxed text-ivory/85 [animation-delay:160ms] sm:text-base">
                Find your next stay, discover affordable essentials, exchange what you own, and give unused things a second life.
              </p>
              <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:240ms]">
                <Button asChild variant="light" size="lg"><Link href="/search">Explore Marketplace <ArrowRight className="h-4 w-4" /></Link></Button>
                <Button asChild variant="ghostLight" size="lg"><Link href="/sell">List an Item</Link></Button>
              </div>
            </div>
          </div>
          <div className="hidden grid-rows-2 lg:col-span-4 lg:grid">
            <Link href="/stay" className="group relative overflow-hidden">
              <Photo src={MODULES.stay.image} alt="A calm, furnished student room" kind="stay" className="absolute inset-0 h-full w-full transition-transform duration-[1.2s] group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              <div className="absolute bottom-6 left-6 text-ivory">
                <p className="eyebrow text-ivory/80">New this week</p>
                <p className="display mt-1 text-3xl">Rooms near the H-12 gate</p>
              </div>
            </Link>
            <Link href="/rent" className="group relative overflow-hidden">
              <Photo src={img("photo-1496181133206-80ce9b88a853", 1200)} alt="Laptop and desk essentials" kind="rent" className="absolute inset-0 h-full w-full transition-transform duration-[1.2s] group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              <div className="absolute bottom-6 left-6 text-ivory">
                <p className="eyebrow text-ivory/80">Exam season</p>
                <p className="display mt-1 text-3xl">Rent tech by the day</p>
              </div>
            </Link>
          </div>
        </div>
        {/* category strip */}
        <div className="border-b border-line bg-paper">
          <Container className="no-scrollbar flex gap-2 overflow-x-auto py-4 md:justify-center">
            {MODULE_ORDER.map((k) => (
              <Link key={k} href={MODULES[k].path} className="shrink-0 border border-line bg-white px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] hover:border-forest hover:text-forest">
                {MODULES[k].banner}
              </Link>
            ))}
          </Container>
        </div>
      </section>

      {/* ------------------------------------------------ SIX BANNERS */}
      <section className="py-20">
        <Container>
          <SectionHeading eyebrow="One platform, six ways to live smarter" title="Shop the campus, your way" intro="From your first room to your final-year clear-out — NUSTStore keeps every part of student life within reach." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
            {MODULE_ORDER.map((k, i) => {
              const m = MODULES[k];
              const big = i < 2;
              return (
                <Link key={k} href={m.path} className={`group relative block overflow-hidden ${big ? "h-[440px] lg:col-span-6 lg:h-[520px]" : "h-[380px] lg:col-span-3 lg:h-[440px]"}`}>
                  <Photo src={m.image} alt={m.banner} kind={k} className="absolute inset-0 h-full w-full transition-transform duration-[1.4s] ease-out group-hover:scale-[1.06]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/80 via-forest-deep/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 text-ivory lg:p-8">
                    <p className="eyebrow text-ivory/70">0{i + 1}</p>
                    <p className={`display mt-1 uppercase tracking-[0.06em] ${big ? "text-4xl lg:text-5xl" : "text-3xl"}`}>{m.banner}</p>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-ivory/85">{m.blurb}</p>
                    <span className="mt-4 inline-flex items-center gap-2 border-b border-ivory/60 pb-1 text-[11px] font-semibold uppercase tracking-[0.16em]">
                      {m.cta} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>

      {/* ------------------------------------------------ FEATURED ACCOMMODATION */}
      <section className="bg-ivory py-20">
        <Container>
          <SectionHeading eyebrow="Featured accommodation" title="Stays near NUST" href="/stay" linkLabel="All stays" />
          <ProductRail items={[...d.stays].sort((a, b) => Number(!!b.verifiedAt) - Number(!!a.verifiedAt))} emptyText="No stays listed yet." emptyHref="/support?topic=accommodation-provider" />
        </Container>
      </section>

      {/* ------------------------------------------------ TRENDING */}
      <section className="py-20">
        <Container>
          <SectionHeading eyebrow="Trending on campus" title="What NUST is looking at" href="/search" />
          <ProductRail items={d.trending.length ? d.trending : d.recent} showKind />
        </Container>
      </section>

      {/* ------------------------------------------------ EDITORIAL: SWAP */}
      <section className="bg-forest text-ivory">
        <div className="grid lg:grid-cols-2">
          <Photo src={img("photo-1529156069898-49953e39b3ac", 1600)} alt="Friends exchanging items on campus" kind="swap" className="min-h-[360px] lg:min-h-[620px]" />
          <div className="flex flex-col justify-center px-6 py-14 sm:px-12 lg:px-20">
            <p className="eyebrow text-sand">The NUSTStore difference</p>
            <h2 className="display mt-4 text-5xl lg:text-6xl">Swap, don&rsquo;t shop.</h2>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ivory/80">
              Your old calculator is someone&rsquo;s exam lifeline. Their spare textbook is your next semester. List what you have, say what you need, and propose a fair exchange — with an optional cash top-up when values don&rsquo;t quite match.
            </p>
            <ol className="mt-8 grid gap-4 text-sm sm:grid-cols-3">
              {["List your item & wishlist", "Receive or send proposals", "Meet, exchange, mark complete"].map((s, i) => (
                <li key={s} className="border-t border-ivory/25 pt-3"><span className="display text-2xl text-sand">0{i + 1}</span><p className="mt-1 text-ivory/85">{s}</p></li>
              ))}
            </ol>
            <div className="mt-10"><Button asChild variant="light"><Link href="/swap">Explore swaps <ArrowRight className="h-4 w-4" /></Link></Button></div>
          </div>
        </div>
      </section>

      <section className="py-20">
        <Container>
          <SectionHeading eyebrow="Student swap picks" title="Ready to trade" href="/swap" />
          <ProductRail items={d.swaps} emptyText="No swaps yet." emptyHref="/sell?type=swap" />
        </Container>
      </section>

      {/* ------------------------------------------------ RECENT + RENTALS */}
      <section className="border-t border-line py-20">
        <Container>
          <SectionHeading eyebrow="Just in" title="Recently listed" href="/search?sort=newest" />
          <ProductRail items={d.recent} showKind />
        </Container>
      </section>
      <section className="bg-sage-mist py-20">
        <Container>
          <SectionHeading eyebrow="Popular rental items" title="Borrow it for the week" href="/rent" intro="Daily, weekly and monthly rates with a live availability calendar — no double bookings." />
          <ProductRail items={[...d.rentals].sort((a, b) => b.reviews.count - a.reviews.count)} emptyText="No rentals yet." emptyHref="/sell?type=rent" />
        </Container>
      </section>

      {/* ------------------------------------------------ DONATIONS + IMPACT */}
      <section className="py-20">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 [&>*]:min-w-0">
            <div className="lg:col-span-4">
              <p className="eyebrow text-brass">Free & donated</p>
              <h2 className="display mt-2 text-5xl">Give things a second life.</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-stone">Books, warm clothes and room essentials, passed on for free. Donors choose who receives each item and mark it complete when collected.</p>
              <div className="mt-8 grid grid-cols-2 gap-px border border-line bg-line">
                {[
                  { n: impact.completed, l: "Successful donations" },
                  { n: impact.listed, l: "Items listed to give" },
                  { n: impact.students, l: "Students taking part" },
                  { n: impact.reused, l: "Items reused, not discarded" },
                ].map((s) => (
                  <div key={s.l} className="bg-paper p-5"><p className="display text-4xl text-forest">{s.n}</p><p className="mt-1 text-xs text-stone">{s.l}</p></div>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-stone">Calculated from recorded donations{demo ? " in the sample dataset" : ""}.</p>
              <Button asChild variant="outline" className="mt-8"><Link href="/donate">See what&rsquo;s free</Link></Button>
            </div>
            <div className="lg:col-span-8"><ProductRail items={d.donations} emptyText="No free items yet." emptyHref="/sell?type=donation" /></div>
          </div>
        </Container>
      </section>

      {/* ------------------------------------------------ CLEANING */}
      <section className="bg-ivory py-20">
        <Container>
          <SectionHeading eyebrow="Clean & care" title="Fresh, without the hassle" href="/care" linkLabel="All services" intro="Picked up from your hostel, returned looking new. Drag to compare." />
          {d.services.filter((s) => s.before && s.after).length === 0 && <ProductRail items={d.services} emptyText="Cleaning services are coming soon." emptyHref="/support?topic=cleaning-provider" />}
          <div className="grid gap-8 md:grid-cols-3">
            {d.services.filter((s) => s.before && s.after).slice(0, 3).map((s) => (
              <div key={s.id} className="bg-white">
                <BeforeAfter before={s.before} after={s.after} alt={s.title} />
                <div className="flex items-start justify-between gap-4 p-5">
                  <div>
                    <Link href={hrefFor("care", s.id)} className="text-[16px] font-medium hover:underline">{s.title}</Link>
                    <p className="mt-1 text-xs text-stone">{s.duration} · {s.provider}</p>
                    {s.reviews.average != null && <p className="mt-2 flex items-center gap-1.5 text-xs text-stone"><Stars value={s.reviews.average} size={11} /> {s.reviews.count} reviews</p>}
                  </div>
                  <p className="shrink-0 font-semibold text-forest">{formatPKR(s.price)}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ------------------------------------------------ MOST TRUSTED */}
      {d.trusted.length > 0 && <section className="py-20">
        <Container>
          <SectionHeading eyebrow="Most trusted listings" title="Inspected by NUSTStore" href="/search?inspected=1" intro="Ranked by weighted inspection score — hygiene, condition, functionality, safety and more, assessed in person." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {d.trusted.slice(0, 6).map((l, i) => (
              <Link key={l.id} href={hrefFor(l.module, l.id)} className="group flex gap-4 border border-line bg-white p-3 transition-colors hover:border-forest">
                <Photo src={l.images[0]} alt={l.title} kind={l.module} className="h-28 w-24 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="eyebrow text-[10px] text-stone">#{i + 1} · {MODULES[l.module].label}</p>
                  <p className="mt-1 line-clamp-2 text-[15px] font-medium group-hover:underline">{l.title}</p>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <InspectionBadge report={l.inspection} />
                    <span className="display text-2xl text-forest">{reportScore(l.inspection)?.toFixed(2)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>}

      {/* ------------------------------------------------ HOW IT WORKS */}
      <section className="border-y border-line bg-paper py-20" id="how">
        <Container>
          <SectionHeading eyebrow="How NUSTStore works" title="Simple. Verified. Student-first." href="/how-it-works" linkLabel="Learn more" />
          <div className="grid gap-10 md:grid-cols-4">
            {[
              { I: Users, t: "Join with your NUST e-mail", b: "Every member is a verified student. Providers and inspectors are approved separately." },
              { I: Search, t: "Discover & compare", b: "Search stays, rentals, swaps, sales, donations and services. Filter by price, distance and inspection score." },
              { I: MessageSquare, t: "Request, don't guess", b: "Send a structured request. Contact details are shared only once it's accepted." },
              { I: Handshake, t: "Complete & review", b: "Meet on campus, mark it complete and leave a review. Disputes are handled by our team." },
            ].map(({ I, t, b }, i) => (
              <div key={t}>
                <div className="flex items-center gap-3"><span className="display text-4xl text-sand">0{i + 1}</span><I className="h-5 w-5 text-forest" strokeWidth={1.5} /></div>
                <p className="mt-4 text-[17px] font-semibold">{t}</p>
                <p className="mt-2 text-sm leading-relaxed text-stone">{b}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ------------------------------------------------ COMMUNITY IMPACT */}
      <section className="py-20">
        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="eyebrow text-brass">Community impact</p>
              <h2 className="display mt-2 text-5xl">Less waste. More sharing. A kinder campus.</h2>
              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-stone">
                Every rental, swap and donation keeps a useful thing in circulation for another student. We report these numbers straight from the platform — no estimates, no rounding up.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { I: PackageCheck, n: activeCount, l: "Active listings" },
                { I: ClipboardCheck, n: d.trusted.length, l: "Listings with an approved inspection" },
                { I: Recycle, n: d.rentals.length + d.swaps.length, l: "Items available to share or swap" },
                { I: Leaf, n: impact.reused, l: "Items given a second life" },
              ].map(({ I, n, l }) => (
                <div key={l} className="border border-line bg-white p-6">
                  <I className="h-5 w-5 text-forest" strokeWidth={1.5} />
                  <p className="display mt-4 text-5xl text-forest">{n}</p>
                  <p className="mt-1 text-sm text-stone">{l}</p>
                </div>
              ))}
              {demo && <p className="col-span-2 text-[11px] text-stone">Counts reflect the sample dataset shown in demo mode.</p>}
            </div>
          </div>
        </Container>
      </section>

      {/* ------------------------------------------------ REVIEWS (sample testimonials only in demo mode) */}
      {demo && <section className="bg-forest-deep py-20 text-ivory">
        <Container>
          <p className="eyebrow text-sand">Student reviews {demo && <span className="ml-2 text-ivory/50">· sample testimonials</span>}</p>
          <h2 className="display mt-2 text-5xl">Heard around campus</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {demoReviews.map((r) => (
              <figure key={r.name} className="flex flex-col border border-ivory/15 p-6">
                <div className="flex gap-0.5">{Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-sand text-sand" />)}</div>
                <blockquote className="display mt-4 flex-1 text-[22px] leading-snug text-ivory/95">&ldquo;{r.body}&rdquo;</blockquote>
                <figcaption className="mt-6 text-sm"><span className="font-semibold">{r.name}</span><span className="block text-xs text-ivory/60">{r.school}</span></figcaption>
              </figure>
            ))}
          </div>
        </Container>
      </section>}

      {/* ------------------------------------------------ FAQ */}
      <section className="py-20" id="faq">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow text-brass">Frequently asked</p>
            <h2 className="display mt-2 text-5xl">Questions, answered.</h2>
            <p className="mt-4 text-sm text-stone">Can&rsquo;t find what you need? <Link href="/support" className="text-forest underline underline-offset-4">Contact support</Link>.</p>
            <div className="mt-8 flex items-center gap-3 bg-sage-mist p-4 text-sm"><ShieldCheck className="h-5 w-5 shrink-0 text-forest" />Read how our <Link href="/trust" className="font-semibold text-forest underline underline-offset-4">inspection framework</Link> works.</div>
          </div>
          <div className="lg:col-span-8"><Faq /></div>
        </Container>
      </section>
    </>
  );
}
