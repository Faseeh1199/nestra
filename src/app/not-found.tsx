import Link from "next/link";
import { Container } from "@/components/section";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow text-brass">404</p>
      <h1 className="display mt-2 text-6xl">This one&rsquo;s found a new home.</h1>
      <p className="mt-3 max-w-md text-stone">The listing may have been sold, swapped, given away — or never existed.</p>
      <Button asChild className="mt-8"><Link href="/search">Keep exploring</Link></Button>
    </Container>
  );
}
