/**
 * DEMO DATA — used only when Supabase is not configured.
 * Every listing, person and report below is a fictional sample for previewing
 * the interface. The UI shows a "Demo data" banner whenever this file is the source.
 */
import { buildCriteria } from "@/lib/inspection";
import type {
  CareService, DonateListing, InspectionReport, Owner, RentListing, SaleListing, StayListing, SwapListing, TemplateKey,
} from "@/lib/types";

import { img } from "@/lib/img";
export { img };
const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const ago = (n: number) => new Date(Date.now() - n * 3600000).toISOString();

const people: Record<string, Owner> = {
  ayesha: { id: "u-ayesha", name: "Ayesha K.", school: "SEECS", studentVerified: true, memberSince: "2025-09-02" },
  hamza: { id: "u-hamza", name: "Hamza R.", school: "SMME", studentVerified: true, memberSince: "2025-10-14" },
  zara: { id: "u-zara", name: "Zara M.", school: "S3H", studentVerified: true, memberSince: "2026-01-20" },
  bilal: { id: "u-bilal", name: "Bilal A.", school: "NBS", studentVerified: false, memberSince: "2026-08-30" },
  fatima: { id: "u-fatima", name: "Fatima N.", school: "SCME", studentVerified: true, memberSince: "2025-11-05" },
  usman: { id: "u-usman", name: "Usman T.", school: "NICE", studentVerified: true, memberSince: "2026-02-11" },
  greenleaf: { id: "p-greenleaf", name: "Greenleaf Residences", studentVerified: false, memberSince: "2025-08-01" },
  margalla: { id: "p-margalla", name: "Margalla View Hostels", studentVerified: false, memberSince: "2025-07-12" },
  freshkicks: { id: "c-freshkicks", name: "FreshStep Care Studio", studentVerified: false, memberSince: "2026-03-01" },
  storeCare: { id: "c-store", name: "NUSTStore Care Team", studentVerified: false, memberSince: "2025-07-01" },
};

function report(id: string, t: TemplateKey, scores: number[], notes: string, inspector = "NUSTStore Quality Team", daysAgo = 12, photos: string[] = []): InspectionReport {
  return {
    id, templateKey: t, status: "approved", inspectedOn: day(-daysAgo), inspector, notes, photos, criteria: buildCriteria(t, scores),
  };
}

const noReviews = { average: null, count: 0 };

/* ------------------------------------------------------------------ STAY */
export const stays: StayListing[] = [
  {
    id: "stay-greenleaf-single", module: "stay", title: "Greenleaf Residences — Single Rooms", category: "Girls' hostel",
    description: "Quiet, well-lit single rooms in a purpose-built girls' residence. Study desks in every room, a shared lounge with a reading corner and a rooftop for evening walks.",
    images: [img("photo-1522771739844-6a9f6d5f14af"), img("photo-1505693416388-ac5ce068fe85"), img("photo-1556911220-bff31c812dba"), img("photo-1540518614846-7eded433c457")],
    location: "Sector H-13, Islamabad", createdAt: ago(30), owner: people.greenleaf, featured: true,
    gender: "girls", roomType: "single", term: "long", monthlyRent: 38000, deposit: 38000, distanceKm: 1.4, capacity: 1, roomsAvailable: 3,
    availableFrom: day(5), facilities: { furnished: true, attachedBath: true, ac: true, wifi: true, laundry: true, mess: true, backup: true, security: true },
    securityNotes: "24/7 female warden, CCTV in corridors, biometric entry.", rules: ["Entry closes at 10:00 pm", "No overnight guests", "Visitors in lounge only"],
    verifiedAt: day(-20),
    inspection: report("ir-stay-1", "accommodation", [5, 5, 4, 5, 4, 5], "Rooms matched photos. Washrooms clean, water pressure good. Generator tested during visit.", "NUSTStore Quality Team", 20),
    reviews: { average: 4.7, count: 18, items: [{ author: "Maryam S.", rating: 5, body: "Feels safe and genuinely quiet in exam season.", date: day(-40) }, { author: "Hira T.", rating: 4, body: "Mess food is decent, Wi-Fi drops at night sometimes.", date: day(-75) }] },
  },
  {
    id: "stay-margalla-shared", module: "stay", title: "Margalla View — Shared Twin Rooms", category: "Boys' hostel",
    description: "Spacious twin-sharing rooms with large windows facing the Margalla hills. Walking distance to the H-12 gate with a shuttle at peak hours.",
    images: [img("photo-1555854877-bab0e564b8d5"), img("photo-1595526114035-0d45ed16cfbf"), img("photo-1484101403633-562f891dc89a")],
    location: "Golra Mor, Islamabad", createdAt: ago(80), owner: people.margalla, featured: true,
    gender: "boys", roomType: "shared", term: "both", monthlyRent: 22000, deposit: 15000, distanceKm: 2.1, capacity: 2, roomsAvailable: 6,
    availableFrom: day(0), facilities: { furnished: true, attachedBath: false, ac: false, wifi: true, laundry: true, mess: true, backup: true, security: true },
    securityNotes: "Guard at gate from 8 pm to 8 am, visitor register.", rules: ["No smoking indoors", "Quiet hours 11 pm – 7 am"],
    verifiedAt: day(-45),
    inspection: report("ir-stay-2", "accommodation", [4, 4, 4, 4, 3, 4], "Clean and as described. Some common-washroom fittings due for replacement — owner informed.", "NUSTStore Quality Team", 45),
    reviews: { average: 4.2, count: 11 },
  },
  {
    id: "stay-e11-studio", module: "stay", title: "E-11 Private Studio Room", category: "Private room",
    description: "Self-contained private room with kitchenette in a family-run building. Ideal for postgraduates wanting independence.",
    images: [img("photo-1560448204-e02f11c3d0e2"), img("photo-1502672260266-1c1ef2d93688"), img("photo-1586023492125-27b2c045efd7")],
    location: "Sector E-11, Islamabad", createdAt: ago(12), owner: people.greenleaf,
    gender: "mixed", roomType: "private", term: "long", monthlyRent: 55000, deposit: 110000, distanceKm: 6.5, capacity: 1, roomsAvailable: 1,
    availableFrom: day(12), facilities: { furnished: true, attachedBath: true, ac: true, wifi: true, laundry: false, mess: false, backup: true, security: true },
    securityNotes: "Gated street with private security.", rules: ["Minimum stay 6 months", "Two months' deposit"],
    verifiedAt: null, inspection: null, reviews: noReviews,
  },
  {
    id: "stay-g13-pg", module: "stay", title: "G-13 Paying Guest — Home Meals", category: "Paying guest",
    description: "A room in a family home with three home-cooked meals a day. A calm option for first-year students new to Islamabad.",
    images: [img("photo-1616594039964-ae9021a400a0"), img("photo-1513694203232-719a280e022f")],
    location: "Sector G-13, Islamabad", createdAt: ago(50), owner: people.margalla,
    gender: "girls", roomType: "paying_guest", term: "long", monthlyRent: 30000, deposit: 10000, distanceKm: 3.2, capacity: 1, roomsAvailable: 1,
    availableFrom: day(20), facilities: { furnished: true, attachedBath: false, ac: false, wifi: true, laundry: true, mess: true, backup: false, security: false },
    securityNotes: "Family residence.", rules: ["Family house rules apply", "Curfew 9:30 pm"],
    verifiedAt: null, inspection: null, reviews: { average: 4.5, count: 4 },
  },
  {
    id: "stay-h12-short", module: "stay", title: "Campus Edge — Short Stays", category: "Short-term",
    description: "Weekly and monthly beds for interns, exchange students and those between hostels. Linen included.",
    images: [img("photo-1631049307264-da0ec9d70304"), img("photo-1618221195710-dd6b41faaea6")],
    location: "Sector H-12 (adjacent), Islamabad", createdAt: ago(6), owner: people.greenleaf, featured: true,
    gender: "boys", roomType: "shared", term: "short", monthlyRent: 26000, deposit: 5000, distanceKm: 0.8, capacity: 3, roomsAvailable: 4,
    availableFrom: day(1), facilities: { furnished: true, attachedBath: true, ac: true, wifi: true, laundry: true, mess: false, backup: true, security: true },
    securityNotes: "Card-access entrance, CCTV.", rules: ["Minimum 1 week", "ID required at check-in"],
    verifiedAt: day(-8),
    inspection: report("ir-stay-3", "accommodation", [5, 4, 5, 5, 4, 5], "New building, excellent upkeep. Beds and linen in very good condition.", "NUSTStore Quality Team", 8),
    reviews: { average: 4.6, count: 7 },
  },
  {
    id: "stay-b17-budget", module: "stay", title: "B-17 Budget Hostel — Triple Rooms", category: "Boys' hostel",
    description: "An affordable triple-sharing option with a busy mess and a strong student community. Van service to campus.",
    images: [img("photo-1598928506311-c55ded91a20c"), img("photo-1524758631624-e2822e304c36")],
    location: "B-17, Islamabad", createdAt: ago(200), owner: people.margalla,
    gender: "boys", roomType: "shared", term: "long", monthlyRent: 16000, deposit: 8000, distanceKm: 9.0, capacity: 3, roomsAvailable: 2,
    availableFrom: day(3), facilities: { furnished: true, attachedBath: false, ac: false, wifi: true, laundry: false, mess: true, backup: true, security: true },
    securityNotes: "Night guard.", rules: ["Mess fee included", "Van at 7:30 am"],
    verifiedAt: null, inspection: null, reviews: { average: 3.8, count: 9 },
  },
];

/* ------------------------------------------------------------------ RENT */
export const rentals: RentListing[] = [
  {
    id: "rent-casio-991", module: "rent", title: "Casio fx-991EX ClassWiz", category: "Calculators",
    description: "Exam-approved scientific calculator. Perfect for mids and finals week. Comes with hard cover.",
    images: [img("photo-1564466809058-bf4114d55352"), img("photo-1434030216411-0b793f4b4173")],
    location: "SEECS, NUST", createdAt: ago(5), owner: people.ayesha, featured: true,
    condition: "like_new", rates: { day: 150, week: 700, month: 2000 }, deposit: 2000,
    booked: [{ start: day(3), end: day(6) }, { start: day(14), end: day(16) }],
    instructions: "Pickup from SEECS lobby, 9 am – 5 pm. Return with cover.", managed: false,
    inspection: report("ir-rent-1", "item_electrical", [5, 5, 5, 5, 5, 4, 5, 5], "All functions tested including complex mode and matrices. Solar and battery working.", "NUSTStore Quality Team", 4),
    reviews: { average: 4.9, count: 12 },
  },
  {
    id: "rent-dslr", module: "rent", title: "Canon EOS 200D with 18–55mm", category: "Electronics",
    description: "Great for society events, projects and portfolios. Includes 64GB card, charger and spare battery.",
    images: [img("photo-1516035069371-29a1b244cc32"), img("photo-1502920917128-1aa500764cbd")],
    location: "C1 Hostel, NUST", createdAt: ago(20), owner: people.hamza, featured: true,
    condition: "good", rates: { day: 1200, week: 6500 }, deposit: 25000,
    booked: [{ start: day(1), end: day(2) }],
    instructions: "Managed rental — NUSTStore desk holds the deposit and checks the camera at return.", managed: true,
    inspection: report("ir-rent-2", "item_electrical", [4, 4, 4, 5, 5, 5, 5, 4], "Shutter count ~11k. Minor scuffs on grip. Sensor clean.", "NUSTStore Quality Team", 9),
    reviews: { average: 4.6, count: 8 },
  },
  {
    id: "rent-mini-fridge", module: "rent", title: "Haier Mini Fridge (50 L)", category: "Appliances",
    description: "Compact fridge ideal for a hostel room. Rent by the month for the semester.",
    images: [img("photo-1571175443880-49e1d25b2bc5"), img("photo-1556911220-bff31c812dba")],
    location: "Sector H-13", createdAt: ago(48), owner: people.usman,
    condition: "good", rates: { month: 3500 }, deposit: 6000, booked: [], instructions: "Collection by car/rickshaw required.", managed: false,
    inspection: null, reviews: noReviews,
  },
  {
    id: "rent-badminton", module: "rent", title: "Yonex Badminton Racket Pair + Shuttles", category: "Sports equipment",
    description: "Two rackets with a tube of feather shuttles. Great for the sports complex evenings.",
    images: [img("photo-1626224583764-f87db24ac4ea"), img("photo-1461896836934-ffe607ba8211")],
    location: "Sports Complex, NUST", createdAt: ago(30), owner: people.zara,
    condition: "good", rates: { day: 200, week: 900 }, deposit: 2500, booked: [], instructions: "Return shuttles in tube.", managed: false,
    inspection: null, reviews: { average: 4.4, count: 5 },
  },
  {
    id: "rent-ps5", module: "rent", title: "PlayStation 5 + 2 Controllers", category: "Gaming equipment",
    description: "For weekend tournaments and hostel nights. Includes FC and two co-op titles.",
    images: [img("photo-1606144042614-b2417e99c4e3"), img("photo-1486401899868-0e435ed85128")],
    location: "Ghazali Hostel, NUST", createdAt: ago(70), owner: people.hamza, featured: true,
    condition: "like_new", rates: { day: 2000, week: 10000 }, deposit: 40000, booked: [{ start: day(5), end: day(7) }],
    instructions: "Managed rental only.", managed: true,
    inspection: report("ir-rent-3", "item_electrical", [5, 4, 5, 5, 5, 5, 5, 4], "Console and controllers tested; no drift. Cables included.", "NUSTStore Quality Team", 15),
    reviews: { average: 4.8, count: 6 },
  },
  {
    id: "rent-textbook-calc", module: "rent", title: "Thomas' Calculus (14th Ed.)", category: "Academic books",
    description: "Hardcover. Ideal for MATH-101/102. Minimal highlighting.",
    images: [img("photo-1544947950-fa07a98d237f"), img("photo-1512820790803-83ca734da794")],
    location: "Central Library, NUST", createdAt: ago(100), owner: people.fatima,
    condition: "good", rates: { week: 300, month: 900 }, deposit: 3000, booked: [], instructions: "Please don't write in the book.", managed: false,
    inspection: null, reviews: { average: 5, count: 3 },
  },
  {
    id: "rent-projector", module: "rent", title: "Portable Projector for Events", category: "Event supplies",
    description: "1080p portable projector with HDMI and tripod. Ideal for society screenings.",
    images: [img("photo-1478720568477-152d9b164e26")],
    location: "SMME, NUST", createdAt: ago(10), owner: people.bilal,
    condition: "good", rates: { day: 1500 }, deposit: 15000, booked: [], instructions: "Test before event; bulb hours ~800.", managed: false,
    inspection: null, reviews: noReviews,
  },
  {
    id: "rent-study-chair", module: "rent", title: "Ergonomic Study Chair", category: "Furniture",
    description: "Mesh-back adjustable chair. Semester-long rental, delivered within H-12.",
    images: [img("photo-1592078615290-033ee584e267"), img("photo-1503602642458-232111445657")],
    location: "Sector H-12", createdAt: ago(130), owner: people.usman,
    condition: "like_new", rates: { month: 2500 }, deposit: 5000, booked: [], instructions: "Free delivery inside campus.", managed: false,
    inspection: report("ir-rent-4", "item_general", [5, 4, 5, 5, 5, 5, 5, 4], "Gas lift and recline tested. Fabric cleaned.", "NUSTStore Quality Team", 30),
    reviews: noReviews,
  },
];

/* ------------------------------------------------------------------ SWAP */
export const swaps: SwapListing[] = [
  {
    id: "swap-calc-for-book", module: "swap", title: "Casio fx-570ES Plus", category: "Calculators",
    description: "Reliable scientific calculator. I've upgraded and would love an engineering textbook in return.",
    images: [img("photo-1574607383476-f517f260d30b"), img("photo-1434030216411-0b793f4b4173")],
    location: "SEECS, NUST", createdAt: ago(9), owner: people.fatima, featured: true,
    condition: "good", wants: ["Engineering Mechanics (Hibbeler)", "Circuit Analysis textbook", "Any Calculus textbook"], flexible: true, estimatedValue: 3500,
    inspection: null, reviews: noReviews,
  },
  {
    id: "swap-hibbeler", module: "swap", title: "Hibbeler — Engineering Mechanics: Statics", category: "Academic books",
    description: "13th edition, clean pages. Looking for a scientific calculator for next semester.",
    images: [img("photo-1532012197267-da84d127e765"), img("photo-1497633762265-9d179a990aa6")],
    location: "SMME, NUST", createdAt: ago(14), owner: people.hamza, featured: true,
    condition: "good", wants: ["Scientific calculator"], flexible: false, estimatedValue: 3000,
    inspection: null, reviews: noReviews,
  },
  {
    id: "swap-jacket", module: "swap", title: "Wool-blend Winter Coat (M)", category: "Clothing",
    description: "Warm charcoal coat, worn one season. Would swap for a medium-size puffer or a good study lamp.",
    images: [img("photo-1539533018447-63fcce2678e3"), img("photo-1489987707025-afc232f7ea0f")],
    location: "Fatima Hostel, NUST", createdAt: ago(40), owner: people.zara,
    condition: "like_new", wants: ["Puffer jacket (M)", "LED study lamp"], flexible: true, estimatedValue: 6000,
    inspection: report("ir-swap-1", "item_general", [5, 5, 5, 5, 5, 5, 5, 5], "Dry-cleaned, no tears or stains. Lining intact.", "NUSTStore Quality Team", 10),
    reviews: noReviews,
  },
  {
    id: "swap-keyboard", module: "swap", title: "Mechanical Keyboard (Brown Switches)", category: "Laptops & accessories",
    description: "Tenkeyless with PBT keycaps. Interested in a wireless mouse plus a laptop stand.",
    images: [img("photo-1587829741301-dc798b83add3"), img("photo-1527864550417-7fd91fc51a46")],
    location: "Rumi Hostel, NUST", createdAt: ago(22), owner: people.usman, featured: true,
    condition: "like_new", wants: ["Wireless mouse + laptop stand", "Noise-cancelling earbuds"], flexible: true, estimatedValue: 9000,
    inspection: null, reviews: noReviews,
  },
  {
    id: "swap-cricket", module: "swap", title: "English Willow Cricket Bat", category: "Sports equipment",
    description: "Knocked-in, size SH. Want a football or a pair of badminton rackets.",
    images: [img("photo-1531415074968-036ba1b575da")],
    location: "Sports Complex, NUST", createdAt: ago(55), owner: people.bilal,
    condition: "good", wants: ["Football (size 5)", "Badminton rackets"], flexible: false,
    inspection: null, reviews: noReviews,
  },
  {
    id: "swap-plants", module: "swap", title: "Indoor Plant Set — 3 Pots", category: "Hostel essentials",
    description: "Snake plant, pothos and a ZZ plant. Moving out — open to anything useful for a new room.",
    images: [img("photo-1485955900006-10f4d324d411")],
    location: "Sector H-13", createdAt: ago(3), owner: people.ayesha,
    condition: "good", wants: ["Open to offers"], flexible: true,
    inspection: null, reviews: noReviews,
  },
];

/* ------------------------------------------------------------------ SALE */
export const sales: SaleListing[] = [
  {
    id: "sale-macbook-air", module: "sale", title: "MacBook Air M1 — 8GB / 256GB", category: "Electronics",
    description: "Space grey, battery health 89%. No dents. Box and original charger included.",
    images: [img("photo-1517336714731-489689fd1ca8"), img("photo-1496181133206-80ce9b88a853"), img("photo-1531297484001-80022131f5a1")],
    location: "SEECS, NUST", createdAt: ago(4), owner: people.ayesha, featured: true,
    condition: "like_new", price: 165000, originalPrice: 240000, negotiable: true, purchaseDate: "2023-02-10",
    inspection: report("ir-sale-1", "item_electrical", [5, 5, 4, 5, 5, 5, 5, 4], "Serial verified with Apple coverage check. Battery 89%. Keyboard, trackpad, ports and speakers tested.", "NUSTStore Quality Team", 3),
    reviews: noReviews,
  },
  {
    id: "sale-sneakers", module: "sale", title: "Nike Air Zoom Pegasus — UK 9", category: "Footwear",
    description: "Running shoes used for one season. Professionally cleaned.",
    images: [img("photo-1542291026-7eec264c27ff"), img("photo-1606107557195-0e29a4b5b4aa")],
    location: "Attar Hostel, NUST", createdAt: ago(11), owner: people.hamza, featured: true,
    condition: "good", price: 9500, originalPrice: 24000, negotiable: true,
    inspection: null, reviews: noReviews,
  },
  {
    id: "sale-study-desk", module: "sale", title: "Solid Wood Study Desk with Drawer", category: "Furniture",
    description: "Sturdy desk, 120 × 60 cm. Must be collected from G-13.",
    images: [img("photo-1518455027359-f3f8164ba6bd"), img("photo-1524758631624-e2822e304c36")],
    location: "Sector G-13", createdAt: ago(60), owner: people.usman,
    condition: "good", price: 12000, negotiable: false,
    inspection: null, reviews: noReviews,
  },
  {
    id: "sale-headphones", module: "sale", title: "Sony WH-1000XM4 Headphones", category: "Electronics",
    description: "Noise cancelling, black. Ear pads replaced last month.",
    images: [img("photo-1505740420928-5e560c06d30e"), img("photo-1583394838336-acd977736f90")],
    location: "SMME, NUST", createdAt: ago(16), owner: people.bilal, featured: true,
    condition: "good", price: 42000, originalPrice: 78000, negotiable: true,
    inspection: report("ir-sale-2", "item_electrical", [4, 5, 4, 5, 5, 4, 5, 4], "ANC, Bluetooth multipoint and battery tested. Case included, cable missing.", "NUSTStore Quality Team", 6),
    reviews: noReviews,
  },
  {
    id: "sale-books-bundle", module: "sale", title: "First-Year Engineering Book Bundle (5)", category: "Books",
    description: "Calculus, Physics, Programming Fundamentals, Applied Chemistry, English. All in good condition.",
    images: [img("photo-1497633762265-9d179a990aa6"), img("photo-1481627834876-b7833e8f5570")],
    location: "Central Library, NUST", createdAt: ago(26), owner: people.fatima,
    condition: "good", price: 6500, originalPrice: 15000, negotiable: true,
    inspection: null, reviews: noReviews,
  },
  {
    id: "sale-backpack", module: "sale", title: "Water-resistant Laptop Backpack", category: "Accessories",
    description: "Fits 15.6\" laptops. USB pass-through. Used for one semester.",
    images: [img("photo-1553062407-98eeb64c6a62"), img("photo-1622560480605-d83c853bc5c3")],
    location: "SEECS, NUST", createdAt: ago(8), owner: people.zara,
    condition: "like_new", price: 4500, originalPrice: 8000, negotiable: false,
    inspection: null, reviews: noReviews,
  },
  {
    id: "sale-kettle", module: "sale", title: "Electric Kettle 1.7 L", category: "Appliances",
    description: "Auto shut-off, descaled. Selling because I'm graduating.",
    images: [img("photo-1594213114663-d94db9b17125")],
    location: "Sector H-13", createdAt: ago(35), owner: people.usman,
    condition: "good", price: 2200, negotiable: true,
    inspection: report("ir-sale-3", "item_electrical", [4, 5, 4, 5, 5, 5, 5, 5], "Auto shut-off and base contacts tested. Descaled.", "NUSTStore Quality Team", 21),
    reviews: noReviews,
  },
  {
    id: "sale-watch", module: "sale", title: "Minimal Leather Strap Watch", category: "Accessories",
    description: "Quartz, 40 mm case. New battery fitted.",
    images: [img("photo-1523275335684-37898b6baf30")],
    location: "S3H, NUST", createdAt: ago(18), owner: people.zara,
    condition: "like_new", price: 5500, originalPrice: 11000, negotiable: true,
    inspection: null, reviews: noReviews,
  },
  {
    id: "sale-football", module: "sale", title: "Adidas Match Football (Size 5)", category: "Sports equipment",
    description: "Used for a few friendlies. Holds air well.",
    images: [img("photo-1517649763962-0c623066013b")],
    location: "Sports Complex, NUST", createdAt: ago(90), owner: people.bilal,
    condition: "good", price: 2800, negotiable: false,
    inspection: null, reviews: noReviews,
  },
  {
    id: "sale-lab-coat", module: "sale", title: "Lab Coat + Safety Goggles", category: "Academic equipment",
    description: "Size M lab coat, washed and ironed, with anti-fog goggles.",
    images: [img("photo-1576086213369-97a306d36557")],
    location: "SCME, NUST", createdAt: ago(28), owner: people.fatima,
    condition: "good", price: 1500, negotiable: false,
    inspection: null, reviews: noReviews,
  },
  {
    id: "sale-denim", module: "sale", title: "Classic Denim Jacket (L)", category: "Clothing",
    description: "Mid-wash, barely worn.",
    images: [img("photo-1576995853123-5a10305d93c0"), img("photo-1434389677669-e08b4cac3105")],
    location: "Sector G-11", createdAt: ago(44), owner: people.hamza,
    condition: "like_new", price: 3800, originalPrice: 7500, negotiable: true,
    inspection: null, reviews: noReviews,
  },
  {
    id: "sale-bedside-lamp", module: "sale", title: "Warm LED Bedside Lamp", category: "Hostel essentials",
    description: "Touch dimmer with three brightness levels.",
    images: [img("photo-1507473885765-e6ed057f782c")],
    location: "Zainab Hostel, NUST", createdAt: ago(2), owner: people.ayesha,
    condition: "new", price: 1800, negotiable: false,
    inspection: null, reviews: noReviews,
  },
];

/* ------------------------------------------------------------------ DONATE */
export const donations: DonateListing[] = [
  {
    id: "don-novels", module: "donate", title: "Box of 12 Novels", category: "Academic books",
    description: "Mix of classics and contemporary fiction. Free to a good reader.",
    images: [img("photo-1512820790803-83ca734da794")], location: "S3H, NUST", createdAt: ago(7), owner: people.zara, featured: true,
    condition: "good", availability: "Weekdays after 4 pm", requests: 3, completedAt: null, inspection: null, reviews: noReviews,
  },
  {
    id: "don-mattress-topper", module: "donate", title: "Mattress Topper (Single)", category: "Hostel accessories",
    description: "Memory foam, washed cover. Moving out of the hostel.",
    images: [img("photo-1631889993959-41b4e9c6e3c5"), img("photo-1595526114035-0d45ed16cfbf")], location: "Fatima Hostel, NUST", createdAt: ago(15), owner: people.ayesha, featured: true,
    condition: "good", availability: "Until 15 December", requests: 2, completedAt: null,
    inspection: report("ir-don-1", "item_general", [4, 5, 4, 5, 5, 5, 5, 5], "Cover washed, foam checked — no stains or odour.", "NUSTStore Quality Team", 5),
    reviews: noReviews,
  },
  {
    id: "don-winter-clothes", module: "donate", title: "Winter Sweaters (3, size M)", category: "Clothing",
    description: "Warm knitwear, washed and folded.",
    images: [img("photo-1434389677669-e08b4cac3105")], location: "Sector H-13", createdAt: ago(20), owner: people.fatima,
    condition: "good", availability: "Evenings", requests: 5, completedAt: null, inspection: null, reviews: noReviews,
  },
  {
    id: "don-stationery", module: "donate", title: "Stationery Kit — Pens, Files, Graph Paper", category: "Stationery",
    description: "Leftover stationery from my final year. Great for first-years.",
    images: [img("photo-1452860606245-08befc0ff44b")], location: "SEECS, NUST", createdAt: ago(1), owner: people.usman, featured: true,
    condition: "new", availability: "Anytime", requests: 1, completedAt: null, inspection: null, reviews: noReviews,
  },
  {
    id: "don-pans", module: "donate", title: "Non-stick Pan & Saucepan", category: "Kitchen essentials",
    description: "Lightly used. Ideal for a shared kitchen.",
    images: [img("photo-1556911220-bff31c812dba")], location: "Sector G-13", createdAt: ago(32), owner: people.hamza,
    condition: "good", availability: "Weekends", requests: 0, completedAt: null, inspection: null, reviews: noReviews,
  },
  {
    id: "don-shoes", module: "donate", title: "Formal Shoes (UK 8)", category: "Shoes",
    description: "Polished black oxfords, worn twice for presentations.",
    images: [img("photo-1460353581641-37baddab0fa2")], location: "NBS, NUST", createdAt: ago(240), owner: people.bilal,
    condition: "like_new", availability: "—", requests: 4, completedAt: day(-3), inspection: null, reviews: noReviews,
  },
  {
    id: "don-fan", module: "donate", title: "Table Fan", category: "Electronics",
    description: "Works fine, 3 speeds.",
    images: [img("photo-1617228069096-4638a7ffc906")], location: "Rumi Hostel, NUST", createdAt: ago(400), owner: people.usman,
    condition: "good", availability: "—", requests: 2, completedAt: day(-12), inspection: null, reviews: noReviews,
  },
  {
    id: "don-chem-book", module: "donate", title: "Applied Chemistry Textbook", category: "Academic books",
    description: "Some pencil notes.",
    images: [img("photo-1544947950-fa07a98d237f")], location: "SCME, NUST", createdAt: ago(500), owner: people.fatima,
    condition: "fair", availability: "—", requests: 1, completedAt: day(-25), inspection: null, reviews: noReviews,
  },
];

/* ------------------------------------------------------------------ CARE */
export const services: CareService[] = [
  {
    id: "care-sneaker-deep", module: "care", title: "Sneaker Deep Clean", category: "Shoe care",
    description: "Hand wash of uppers, midsole whitening, insole deodorising and lace wash. Suede and knit handled separately.",
    images: [img("photo-1608231387042-66d1773070a5"), img("photo-1549298916-b41d501d3772")],
    before: img("photo-1460353581641-37baddab0fa2", 800), after: img("photo-1549298916-b41d501d3772", 800),
    location: "Pickup from all NUST hostels", createdAt: ago(100), owner: people.freshkicks, featured: true,
    price: 1200, duration: "48 hours", provider: "FreshStep Care Studio", availability: "Mon – Sat", requiresSpecialist: false, specialistQualified: false,
    inspection: report("ir-care-1", "cleaning_service", [5, 5, 4, 5, 4], "Mystery-shopper audit on 3 pairs. Excellent results; one order delivered 6 hours late.", "NUSTStore Quality Team", 14),
    reviews: { average: 4.8, count: 41, items: [{ author: "Ali H.", rating: 5, body: "My white sneakers look new again.", date: day(-10) }] },
  },
  {
    id: "care-backpack", module: "care", title: "Backpack & Bag Wash", category: "Bag care",
    description: "Gentle wash for backpacks, tote bags and gym bags. Zippers lubricated.",
    images: [img("photo-1553062407-98eeb64c6a62")], before: img("photo-1622560480605-d83c853bc5c3", 800), after: img("photo-1553062407-98eeb64c6a62", 800),
    location: "Pickup from all NUST hostels", createdAt: ago(90), owner: people.freshkicks,
    price: 900, duration: "48 hours", provider: "FreshStep Care Studio", availability: "Mon – Sat", requiresSpecialist: false, specialistQualified: false,
    inspection: null, reviews: { average: 4.5, count: 16 },
  },
  {
    id: "care-mattress", module: "care", title: "Mattress Steam Sanitising", category: "Hostel item cleaning",
    description: "Vacuum, steam treatment and deodorising for single mattresses in your room.",
    images: [img("photo-1631889993959-41b4e9c6e3c5"), img("photo-1595526114035-0d45ed16cfbf")], before: img("photo-1631889993959-41b4e9c6e3c5", 800), after: img("photo-1595526114035-0d45ed16cfbf", 800),
    location: "In-room service, NUST hostels", createdAt: ago(60), owner: people.storeCare, featured: true,
    price: 2500, duration: "1.5 hours on-site", provider: "NUSTStore Care Team", availability: "Weekends", requiresSpecialist: false, specialistQualified: false,
    inspection: report("ir-care-2", "cleaning_service", [4, 5, 5, 5, 4], "Equipment and products checked. Team arrived on time.", "NUSTStore Quality Team", 30),
    reviews: { average: 4.6, count: 22 },
  },
  {
    id: "care-sofa", module: "care", title: "Sofa & Chair Shampoo", category: "Furniture cleaning",
    description: "Fabric shampoo and extraction for sofas, study chairs and cushions.",
    images: [img("photo-1555041469-a586c61ea9bc")], before: img("photo-1586023492125-27b2c045efd7", 800), after: img("photo-1555041469-a586c61ea9bc", 800),
    location: "On-site, within 10 km of NUST", createdAt: ago(40), owner: people.storeCare,
    price: 1800, duration: "2 hours on-site", provider: "NUSTStore Care Team", availability: "By appointment", requiresSpecialist: false, specialistQualified: false,
    inspection: null, reviews: { average: 4.3, count: 9 },
  },
  {
    id: "care-laptop-exterior", module: "care", title: "Laptop Exterior & Keyboard Clean", category: "Electronics cleaning",
    description: "External surfaces, keyboard and ports only — device is not opened. Performed by a technician trained in ESD-safe handling.",
    images: [img("photo-1588872657578-7efd1f1555ed"), img("photo-1587829741301-dc798b83add3")], before: img("photo-1587829741301-dc798b83add3", 800), after: img("photo-1588872657578-7efd1f1555ed", 800),
    location: "Drop-off at SEECS desk", createdAt: ago(20), owner: people.storeCare,
    price: 1000, duration: "Same day", provider: "NUSTStore Care Team (certified technician)", availability: "Tue & Thu", requiresSpecialist: true, specialistQualified: true,
    inspection: null, reviews: { average: 4.7, count: 6 },
  },
  {
    id: "care-fan-iron", module: "care", title: "Fan & Iron Cleaning", category: "Appliance cleaning",
    description: "Pedestal/table fan blade and grill cleaning; iron soleplate descaling.",
    images: [img("photo-1617228069096-4638a7ffc906")], before: img("photo-1617228069096-4638a7ffc906", 800), after: img("photo-1617228069096-4638a7ffc906", 800),
    location: "Drop-off at hostel reception", createdAt: ago(10), owner: people.storeCare,
    price: 600, duration: "24 hours", provider: "NUSTStore Care Team", availability: "Mon – Fri", requiresSpecialist: false, specialistQualified: false,
    inspection: null, reviews: noReviews,
  },
  {
    // Listed but NOT publicly offered: requires a specialist that has not been confirmed.
    id: "care-electronics-internal", module: "care", title: "Internal Electronics Dust Clean", category: "Electronics cleaning",
    description: "Opening devices for internal dust removal and repasting.",
    images: [img("photo-1531297484001-80022131f5a1")], before: "", after: "",
    location: "—", createdAt: ago(5), owner: people.storeCare,
    price: 2500, duration: "2 days", provider: "Awaiting qualified provider", availability: "Not available", requiresSpecialist: true, specialistQualified: false,
    inspection: null, reviews: noReviews,
  },
];

export const reviews = [
  { name: "Maryam S.", school: "SEECS · 3rd year", body: "Found a verified room 1.4 km from the gate within a week. The inspection report sold it for me — I knew exactly what I was walking into.", rating: 5 },
  { name: "Ahmed R.", school: "SMME · 2nd year", body: "Swapped my old calculator for the Hibbeler I needed. No cash, no hassle — exactly how campus should work.", rating: 5 },
  { name: "Noor F.", school: "S3H · 1st year", body: "Rented a DSLR for our society's event. The managed rental meant I didn't have to chase anyone for the deposit.", rating: 4 },
  { name: "Hassan J.", school: "NBS · Final year", body: "Sold half my room before graduating and donated the rest. Everything found a second home in days.", rating: 5 },
];
