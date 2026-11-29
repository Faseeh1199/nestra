"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { toggleWish, useWishlist } from "@/lib/local-store";
import { Container, EmptyState } from "@/components/section";
import { Photo } from "@/components/photo";
import { Button } from "@/components/ui/button";

export default function WishlistPage() {
  const list = useWishlist();
  return (
    <Container className="py-12">
      <p className="eyebrow text-brass">Saved for later</p>
      <h1 className="display mt-2 text-5xl">Wishlist</h1>
      <p className="mt-2 text-sm text-stone">{list.length} saved {list.length === 1 ? "item" : "items"} · stored on this device{" "}and synced to your account when signed in.</p>
      <div className="mt-10">
        {list.length === 0 ? (
          <EmptyState title="Nothing saved yet" body="Tap the heart on any stay, rental, swap or item to keep it here." action={<Button asChild><Link href="/search">Start exploring</Link></Button>} />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-5">
            {list.map((w) => (
              <div key={w.id} className="group relative">
                <Link href={w.href}><Photo src={w.image} alt={w.title} className="aspect-[4/5]" /></Link>
                <button onClick={() => toggleWish(w)} aria-label={`Remove ${w.title}`} className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-paper/90 hover:bg-white"><X className="h-4 w-4" /></button>
                <Link href={w.href} className="mt-3 line-clamp-2 block text-sm font-medium hover:underline">{w.title}</Link>
                <p className="mt-1 text-sm font-semibold text-forest">{w.price}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}
