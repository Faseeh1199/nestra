"use client";

import { Container } from "@/components/section";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <Container className="flex min-h-[50vh] flex-col items-center justify-center py-20 text-center">
      <h1 className="display text-5xl">Something went wrong.</h1>
      <p className="mt-3 text-stone">Please try again. If it keeps happening, contact support.</p>
      <button onClick={reset} className="mt-6 h-11 bg-forest px-6 text-[12px] font-semibold uppercase tracking-[0.14em] text-ivory">Try again</button>
    </Container>
  );
}
