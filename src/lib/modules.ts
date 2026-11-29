import { img } from "@/lib/img";
import type { Module } from "@/lib/types";

export interface ModuleMeta {
  key: Module;
  label: string;
  nav: string;
  path: string;
  banner: string;
  blurb: string;
  cta: string;
  image: string;
  categories: string[];
  noun: string;
}

export const MODULES: Record<Module, ModuleMeta> = {
  stay: {
    key: "stay", label: "Stay", nav: "Stay", path: "/stay", banner: "Find Your Stay",
    blurb: "Hostels, shared and single rooms, and paying-guest homes around NUST — with verification visits and inspection reports.",
    cta: "Browse stays", image: img("photo-1522771739844-6a9f6d5f14af", 1600), noun: "stay",
    categories: ["Boys' hostel", "Girls' hostel", "Private room", "Shared room", "Single room", "Paying guest", "Short-term", "Long-term"],
  },
  rent: {
    key: "rent", label: "Rent", nav: "Rent", path: "/rent", banner: "Rent It",
    blurb: "Access cameras, calculators, appliances and more — by the day, week or month, without buying.",
    cta: "Start renting", image: img("photo-1516035069371-29a1b244cc32", 1600), noun: "rental",
    categories: ["Electronics", "Calculators", "Academic books", "Laptops & accessories", "Appliances", "Sports equipment", "Gaming equipment", "Hostel essentials", "Furniture", "Kitchen equipment", "Event supplies", "Miscellaneous"],
  },
  swap: {
    key: "swap", label: "Swap", nav: "Swap", path: "/swap", banner: "Swap It",
    blurb: "Trade what you no longer need for what you do — student to student, no cash required.",
    cta: "Explore swaps", image: img("photo-1532012197267-da84d127e765", 1600), noun: "swap",
    categories: ["Academic books", "Calculators", "Laptops & accessories", "Clothing", "Sports equipment", "Hostel essentials", "Electronics", "Miscellaneous"],
  },
  sale: {
    key: "sale", label: "Buy & Sell", nav: "Buy & Sell", path: "/shop", banner: "Buy & Sell",
    blurb: "Affordable pre-owned essentials from fellow NUSTians, with optional platform inspection.",
    cta: "Shop pre-owned", image: img("photo-1517336714731-489689fd1ca8", 1600), noun: "item",
    categories: ["Electronics", "Furniture", "Books", "Clothing", "Footwear", "Appliances", "Accessories", "Sports equipment", "Hostel essentials", "Academic equipment", "Miscellaneous"],
  },
  donate: {
    key: "donate", label: "Donate", nav: "Donate", path: "/donate", banner: "Give It Away",
    blurb: "Pass on books, clothes and room essentials to students who need them. Free, always.",
    cta: "See donations", image: img("photo-1497633762265-9d179a990aa6", 1600), noun: "donation",
    categories: ["Academic books", "Clothing", "Shoes", "Furniture", "Electronics", "Kitchen essentials", "Hostel accessories", "Stationery", "Miscellaneous"],
  },
  care: {
    key: "care", label: "Care & Cleaning", nav: "Care & Cleaning", path: "/care", banner: "Clean & Care",
    blurb: "Book sneaker, bag, mattress and furniture cleaning — picked up from your hostel, audited for quality.",
    cta: "Book a service", image: img("photo-1608231387042-66d1773070a5", 1600), noun: "service",
    categories: ["Shoe care", "Bag care", "Hostel item cleaning", "Furniture cleaning", "Electronics cleaning", "Appliance cleaning"],
  },
};

export const MODULE_ORDER: Module[] = ["stay", "rent", "swap", "sale", "donate", "care"];
export const hrefFor = (m: Module, id: string) => `${MODULES[m].path}/${id}`;
