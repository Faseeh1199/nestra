import { Info } from "lucide-react";

export function DemoBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div className="border-b border-brass/30 bg-beige/70 text-charcoal">
      <div className="mx-auto flex max-w-[1440px] items-start gap-2 px-4 py-2 text-[12px] sm:px-6 lg:px-10">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brass" />
        <p>
          <strong>Demo mode.</strong> Listings shown are fictional samples and the database is not connected
          {compact ? "." : " — requests you make are stored only in this browser. Add Supabase keys to go live."}
        </p>
      </div>
    </div>
  );
}
