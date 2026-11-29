"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Module } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Photo } from "./photo";

export function Gallery({ images, alt, kind }: { images: string[]; alt: string; kind: Module }) {
  const [i, setI] = useState(0);
  const list = images.length ? images : [""];
  const go = (d: number) => setI((p) => (p + d + list.length) % list.length);
  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {list.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto md:w-20 md:flex-col">
          {list.map((src, idx) => (
            <button key={idx} onClick={() => setI(idx)} aria-label={`Show photo ${idx + 1}`} className={cn("shrink-0 border-2 transition", idx === i ? "border-forest" : "border-transparent opacity-70 hover:opacity-100")}>
              <Photo src={src} alt="" kind={kind} className="h-20 w-16 md:h-24 md:w-20" />
            </button>
          ))}
        </div>
      )}
      <div className="relative flex-1">
        <Photo key={i} src={list[i]} alt={`${alt} — photo ${i + 1} of ${list.length}`} kind={kind} priority className="aspect-[4/5] w-full md:aspect-[5/6]" />
        {list.length > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center bg-paper/90 hover:bg-white"><ChevronLeft className="h-5 w-5" /></button>
            <button onClick={() => go(1)} aria-label="Next photo" className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center bg-paper/90 hover:bg-white"><ChevronRight className="h-5 w-5" /></button>
            <span className="absolute bottom-3 right-3 bg-charcoal/70 px-2 py-1 text-[11px] text-ivory">{i + 1} / {list.length}</span>
          </>
        )}
      </div>
    </div>
  );
}
