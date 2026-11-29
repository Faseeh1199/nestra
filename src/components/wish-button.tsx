"use client";

import { Heart } from "lucide-react";
import { toggleWish, useWishlist, type WishEntry } from "@/lib/local-store";
import { toggleFavouriteAction } from "@/app/actions";
import { cn } from "@/lib/utils";

export function WishButton({ entry, className, label = false }: { entry: WishEntry; className?: string; label?: boolean }) {
  const list = useWishlist();
  const on = list.some((w) => w.id === entry.id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Remove ${entry.title} from wishlist` : `Save ${entry.title} to wishlist`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const now = toggleWish(entry);
        void toggleFavouriteAction({ module: entry.module, id: entry.id, on: now });
      }}
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-colors",
        label ? "h-11 border border-line px-4 text-[12px] font-semibold uppercase tracking-[0.08em] hover:border-forest" : "h-9 w-9 rounded-full bg-paper/90 backdrop-blur hover:bg-white",
        className,
      )}
    >
      <Heart className={cn("h-4 w-4", on ? "fill-clay text-clay" : "text-charcoal")} strokeWidth={1.6} />
      {label && (on ? "Saved" : "Save")}
    </button>
  );
}
