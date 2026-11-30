"use client";

import { useState } from "react";
import { BedDouble, BookOpen, Package, Repeat2, Sparkles, Gift } from "lucide-react";
import { cn } from "@/lib/utils";

const icons = { stay: BedDouble, rent: Package, swap: Repeat2, sale: BookOpen, donate: Gift, care: Sparkles } as const;

/** Lazy-loaded image with a branded tonal fallback if the source fails. */
export function Photo({
  src, alt, className, kind = "sale", priority = false, sizes,
}: { src?: string; alt: string; className?: string; kind?: keyof typeof icons; priority?: boolean; sizes?: string }) {
  const [state, setState] = useState<"loading" | "ok" | "error">(src ? "loading" : "error");
  const Icon = icons[kind];
  return (
    <div className={cn("relative overflow-hidden bg-beige/60", className)}>
      {state !== "error" && src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onLoad={() => setState("ok")}
          onError={() => setState("error")}
          className={cn("absolute inset-0 h-full w-full object-cover transition-all duration-700", state === "ok" ? "opacity-100" : "opacity-0 scale-[1.02]")}
        />
      )}
      {state === "loading" && <div className="skeleton absolute inset-0" aria-hidden />}
      {state === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-sage-mist to-beige text-forest/60">
          <Icon className="h-8 w-8" strokeWidth={1.25} />
          <span className="eyebrow text-[9px] text-forest/50">NUSTStore</span>
        </div>
      )}
    </div>
  );
}
