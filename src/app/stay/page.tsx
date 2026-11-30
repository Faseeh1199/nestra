import type { Metadata } from "next";
import { getListings } from "@/lib/data";
import { toQuery, type SP } from "@/lib/params";
import { BrowseLayout, ModuleHero, priceRange, locationFilter } from "@/components/module-page";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "Find Your Stay — Hostels & rooms near NUST" };

export default async function StayPage({ searchParams }: { searchParams: SP }) {
  const q = await toQuery(searchParams);
  // map friendly category links to filters
  const cat = String(q.category ?? "");
  const mapped = { ...q };
  if (cat === "Boys' hostel") { mapped.gender = "boys"; delete mapped.category; }
  if (cat === "Girls' hostel") { mapped.gender = "girls"; delete mapped.category; }
  if (cat === "Shared room") { mapped.room = "shared"; delete mapped.category; }
  if (cat === "Single room") { mapped.room = "single"; delete mapped.category; }
  if (cat === "Private room") { mapped.room = "private"; delete mapped.category; }
  if (cat === "Paying guest") { mapped.room = "paying_guest"; delete mapped.category; }
  if (cat === "Short-term") { mapped.term = "short"; delete mapped.category; }
  if (cat === "Long-term") { mapped.term = "long"; delete mapped.category; }
  const items = await getListings("stay", mapped);
  return (
    <>
      <ModuleHero module="stay" />
      <BrowseLayout
        module="stay"
        items={items}
        extraSorts={[{ value: "distance", label: "Distance from NUST" }]}
        intro={
          <p className="mb-8 flex items-start gap-2 bg-sage-mist p-4 text-sm"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
            <span><strong>Verified visit</strong> appears only after a NUSTStore team member has visited the property. Listings without it have not been visited yet — inspect before paying any deposit.</span>
          </p>
        }
        defs={[
          { type: "select", key: "gender", label: "Hostel for", options: [{ value: "boys", label: "Boys" }, { value: "girls", label: "Girls" }, { value: "mixed", label: "Any / private" }] },
          { type: "select", key: "room", label: "Room type", options: [{ value: "single", label: "Single" }, { value: "shared", label: "Shared" }, { value: "private", label: "Private" }, { value: "paying_guest", label: "Paying guest" }] },
          { type: "select", key: "term", label: "Stay length", options: [{ value: "short", label: "Short-term" }, { value: "long", label: "Long-term" }] },
          priceRange("Monthly rent (PKR)"),
          { type: "select", key: "distance", label: "Distance from NUST", options: [{ value: "1", label: "< 1 km" }, { value: "3", label: "< 3 km" }, { value: "5", label: "< 5 km" }, { value: "10", label: "< 10 km" }] },
          locationFilter,
          { type: "toggles", label: "Facilities", options: [
            { key: "furnished", label: "Furnished" }, { key: "attachedBath", label: "Attached bath" }, { key: "ac", label: "AC" }, { key: "wifi", label: "Wi-Fi" },
            { key: "laundry", label: "Laundry" }, { key: "mess", label: "Mess / food" }, { key: "backup", label: "Power backup" }, { key: "security", label: "Security" },
          ] },
          { type: "date", key: "from", label: "Available by" },
          { type: "toggles", label: "Trust", options: [{ key: "inspected", label: "Inspected only" }, { key: "verified", label: "Verified visit" }] },
        ]}
      />
    </>
  );
}
