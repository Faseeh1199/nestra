import { CardGridSkeleton } from "@/components/listing-card";

export default function Loading() {
  return (
    <>
      <div className="skeleton h-[46vh] min-h-[340px]" />
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10"><CardGridSkeleton /></div>
    </>
  );
}
