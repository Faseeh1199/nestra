export type Module = "stay" | "rent" | "swap" | "sale" | "donate" | "care";
export type Condition = "new" | "like_new" | "good" | "fair" | "needs_repair";

export const CONDITION_LABEL: Record<Condition, string> = {
  new: "New",
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
  needs_repair: "Needs repair",
};

export interface Owner {
  id: string;
  name: string;
  school?: string;
  studentVerified: boolean;
  memberSince: string;
}

export interface CriterionScore {
  key: string;
  label: string;
  weight: number; // percent
  score: number; // 1–5
  note?: string;
}

export interface InspectionReport {
  id: string;
  templateKey: TemplateKey;
  status: "approved" | "suspended";
  inspectedOn: string;
  inspector: string; // inspector or team name
  notes: string;
  photos: string[];
  criteria: CriterionScore[];
}

export interface ReviewSummary {
  average: number | null;
  count: number;
  items?: { author: string; rating: number; body: string; date: string }[];
}

interface Base {
  id: string;
  module: Module;
  title: string;
  category: string;
  description: string;
  images: string[];
  location: string;
  createdAt: string;
  owner: Owner;
  inspection: InspectionReport | null;
  reviews: ReviewSummary;
  featured?: boolean;
}

export interface StayListing extends Base {
  module: "stay";
  gender: "boys" | "girls" | "mixed";
  roomType: "single" | "shared" | "private" | "paying_guest";
  term: "short" | "long" | "both";
  monthlyRent: number;
  deposit: number;
  distanceKm: number;
  capacity: number;
  roomsAvailable: number;
  availableFrom: string;
  facilities: {
    furnished: boolean; attachedBath: boolean; ac: boolean; wifi: boolean;
    laundry: boolean; mess: boolean; backup: boolean; security: boolean;
  };
  securityNotes: string;
  rules: string[];
  /** Set only when an admin verification visit has been recorded. */
  verifiedAt: string | null;
}

export interface RentListing extends Base {
  module: "rent";
  condition: Condition;
  rates: { day?: number; week?: number; month?: number };
  deposit: number;
  booked: { start: string; end: string }[];
  instructions: string;
  managed: boolean;
}

export interface SwapListing extends Base {
  module: "swap";
  condition: Condition;
  wants: string[];
  flexible: boolean;
  estimatedValue?: number;
}

export interface SaleListing extends Base {
  module: "sale";
  condition: Condition;
  price: number;
  originalPrice?: number;
  negotiable: boolean;
  purchaseDate?: string;
}

export interface DonateListing extends Base {
  module: "donate";
  condition: Condition;
  availability: string;
  requests: number;
  completedAt: string | null;
}

export interface CareService extends Base {
  module: "care";
  price: number;
  duration: string;
  provider: string;
  availability: string;
  before: string;
  after: string;
  requiresSpecialist: boolean;
  specialistQualified: boolean;
}

export type Listing = StayListing | RentListing | SwapListing | SaleListing | DonateListing | CareService;

export type TemplateKey = "item_general" | "item_electrical" | "accommodation" | "cleaning_service";

export interface ListingQuery {
  q?: string;
  category?: string;
  min?: number;
  max?: number;
  condition?: string;
  sort?: "newest" | "price_asc" | "price_desc" | "score" | "distance";
  [key: string]: string | number | undefined;
}
