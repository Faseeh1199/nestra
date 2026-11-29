import type { CriterionScore, InspectionReport, TemplateKey } from "./types";

export interface TemplateDef {
  key: TemplateKey;
  name: string;
  appliesTo: string;
  criteria: { key: string; label: string; weight: number; hint: string }[];
}

/** Default templates – mirrored in supabase/migrations/0002. Admin can edit weights. */
export const TEMPLATES: Record<TemplateKey, TemplateDef> = {
  item_general: {
    key: "item_general",
    name: "General item inspection",
    appliesTo: "Books, furniture, clothing, sports gear, hostel essentials",
    criteria: [
      { key: "overall_quality", label: "Overall Quality", weight: 20, hint: "General condition and build quality." },
      { key: "hygiene", label: "Hygiene & Cleanliness", weight: 20, hint: "Clean, sanitised where appropriate, fit to use." },
      { key: "physical_condition", label: "Physical Condition", weight: 15, hint: "Scratches, cracks, stains, dents, wear." },
      { key: "functionality", label: "Functionality", weight: 15, hint: "Performs its intended function." },
      { key: "safety", label: "Safety", weight: 15, hint: "Safe to use; extra attention for appliances." },
      { key: "completeness", label: "Completeness", weight: 5, hint: "All accessories and parts included." },
      { key: "authenticity", label: "Authenticity", weight: 5, hint: "Genuine and accurately represented." },
      { key: "value", label: "Value for Money", weight: 5, hint: "Price fair for the condition." },
    ],
  },
  item_electrical: {
    key: "item_electrical",
    name: "Electrical & electronics inspection",
    appliesTo: "Laptops, calculators, appliances, gaming equipment",
    criteria: [
      { key: "overall_quality", label: "Overall Quality", weight: 15, hint: "General condition and build quality." },
      { key: "hygiene", label: "Hygiene & Cleanliness", weight: 10, hint: "Clean surfaces, ports, keys." },
      { key: "physical_condition", label: "Physical Condition", weight: 15, hint: "Casing, screen, hinges, cables." },
      { key: "functionality", label: "Functionality", weight: 20, hint: "Powers on; all functions tested." },
      { key: "safety", label: "Electrical Safety", weight: 25, hint: "Wiring, plugs, battery swelling, heat." },
      { key: "completeness", label: "Completeness", weight: 5, hint: "Charger, cables, manuals." },
      { key: "authenticity", label: "Authenticity", weight: 5, hint: "Genuine model, matches listing." },
      { key: "value", label: "Value for Money", weight: 5, hint: "Price fair for the condition." },
    ],
  },
  accommodation: {
    key: "accommodation",
    name: "Accommodation inspection",
    appliesTo: "Hostels, rooms, paying-guest stays",
    criteria: [
      { key: "hygiene", label: "Hygiene", weight: 20, hint: "Rooms, washrooms, kitchen, common areas." },
      { key: "room_condition", label: "Room Condition", weight: 20, hint: "Walls, furniture, ventilation, light." },
      { key: "facilities", label: "Facilities", weight: 15, hint: "Advertised facilities present and working." },
      { key: "security", label: "Security Arrangements", weight: 20, hint: "Guards, locks, CCTV, entry control." },
      { key: "maintenance", label: "Maintenance", weight: 15, hint: "Plumbing, electrics, responsiveness." },
      { key: "accuracy", label: "Accuracy of Listing", weight: 10, hint: "Photos and details match reality." },
    ],
  },
  cleaning_service: {
    key: "cleaning_service",
    name: "Cleaning service quality audit",
    appliesTo: "Clean & Care services",
    criteria: [
      { key: "cleaning_quality", label: "Cleaning Quality", weight: 30, hint: "Result versus the service promise." },
      { key: "hygiene", label: "Hygiene", weight: 25, hint: "Products, tools and handling." },
      { key: "timeliness", label: "Timeliness", weight: 15, hint: "Delivered within the stated duration." },
      { key: "professionalism", label: "Professionalism", weight: 15, hint: "Communication and care of items." },
      { key: "value", label: "Value for Money", weight: 15, hint: "Price fair for the result." },
    ],
  },
};

export function weightedScore(criteria: Pick<CriterionScore, "weight" | "score">[]) {
  const total = criteria.reduce((s, c) => s + c.weight, 0);
  if (!total) return 0;
  return Math.round((criteria.reduce((s, c) => s + c.score * c.weight, 0) / total) * 100) / 100;
}

export function reportScore(r: InspectionReport | null) {
  if (!r || r.status !== "approved") return null;
  return weightedScore(r.criteria);
}

export function scoreLabel(s: number) {
  if (s >= 4.6) return "Excellent";
  if (s >= 4) return "Very good";
  if (s >= 3.3) return "Good";
  if (s >= 2.5) return "Fair";
  return "Below standard";
}

export function buildCriteria(key: TemplateKey, scores: number[]): CriterionScore[] {
  return TEMPLATES[key].criteria.map((c, i) => ({ key: c.key, label: c.label, weight: c.weight, score: scores[i] ?? 4 }));
}
