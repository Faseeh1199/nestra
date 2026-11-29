"use client";

import { useState } from "react";
import { Photo } from "./photo";

export function BeforeAfter({ before, after, alt }: { before: string; after: string; alt: string }) {
  const [pos, setPos] = useState(50);
  return (
    <div className="relative aspect-[4/3] w-full select-none overflow-hidden">
      <Photo src={after} alt={`${alt} — after`} kind="care" className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Photo src={before} alt={`${alt} — before`} kind="care" className="absolute inset-0 h-full w-full grayscale-[35%]" />
      </div>
      <div className="pointer-events-none absolute inset-y-0 w-px bg-ivory" style={{ left: `${pos}%` }}>
        <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ivory px-2 py-1 text-[10px] font-bold text-forest shadow">◂ ▸</span>
      </div>
      <span className="absolute left-3 top-3 bg-charcoal/70 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory">Before</span>
      <span className="absolute right-3 top-3 bg-forest px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ivory">After</span>
      <input
        type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Compare before and after" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
