import { SB_BRAND_ID } from "@/data/sbArchitecture";

export const SB_PRINT_BRAND_ID = SB_BRAND_ID;

export type PrintMomentKey =
  | "birthday"
  | "anniversary"
  | "wedding"
  | "baby"
  | "graduation"
  | "friends"
  | "sports"
  | "other";

export interface PrintMoment {
  key: PrintMomentKey;
  label: string;
  headline: string;
  description: string;
  cta: string;
}

export const PRINT_MOMENTS: PrintMoment[] = [
  {
    key: "birthday",
    label: "Birthday",
    headline: "Make their birthday unforgettable.",
    description:
      "Personalised birthday tees, age designs, names, birthday crews and matching shirts.",
    cta: "Shop Birthday Designs",
  },
  {
    key: "anniversary",
    label: "Anniversary",
    headline: "Some dates deserve to be worn.",
    description:
      "Couple tees, names, dates, relationship designs and personalised romantic pieces.",
    cta: "Shop Anniversary Designs",
  },
  {
    key: "wedding",
    label: "Wedding",
    headline: "One day. One crew. One story.",
    description:
      "Bride, groom, bridesmaids, groomsmen, family and wedding crew tees.",
    cta: "Shop Wedding Designs",
  },
  {
    key: "baby",
    label: "Baby",
    headline: "Small moments. Big memories.",
    description:
      "Baby shower, mum to be, dad to be, newborn and first birthday designs.",
    cta: "Shop Baby Designs",
  },
  {
    key: "graduation",
    label: "Graduation",
    headline: "You earned the moment. Wear it.",
    description:
      "Graduate names, degree and programme, graduation year and class designs.",
    cta: "Shop Graduation Designs",
  },
  {
    key: "friends",
    label: "Friends/Group",
    headline: "Your people. Your identity.",
    description:
      "Friendship groups, trips, reunions, squads and matching group tees.",
    cta: "Shop Group Designs",
  },
  {
    key: "sports",
    label: "Sports",
    headline: "Represent your team.",
    description:
      "Team shirts, supporter designs, player numbers, names and sports groups.",
    cta: "Shop Sports Designs",
  },
  {
    key: "other",
    label: "Other",
    headline: "Your idea. Our craft.",
    description:
      "Describe any other occasion and request a custom design made for your moment.",
    cta: "Request Custom Design",
  },
];

export const getPrintMoment = (key: string) =>
  PRINT_MOMENTS.find((moment) => moment.key === key);

/** The four SB Print Studio collections shown on the storefront. */
export interface PrintCollection {
  key: "city" | "campus" | "crew" | "culture";
  label: string;
  description: string;
  image: string;
}

export const PRINT_COLLECTIONS: PrintCollection[] = [
  {
    key: "city",
    label: "City",
    description: "Statement tees for town, weekends, and every day in SB.",
    image: "/images/sb/campaign-urban-crew.jpg",
  },
  {
    key: "campus",
    label: "Campus",
    description: "Class, campus, and graduation fits made to represent your crew.",
    image: "/images/sb/blue-streetwear-squad.jpg",
  },
  {
    key: "crew",
    label: "Crew",
    description: "Matching tees for your squad, group, or team.",
    image: "/images/sb/trust-skater-reel.jpg",
  },
  {
    key: "culture",
    label: "Culture",
    description: "Wear what represents you and the moments that matter.",
    image: "/images/sb/sb-vibe-urban-trio.jpg",
  },
];

/** Frontend projection of the four SB themes onto real design moment keys. */
export const PRINT_THEME_MOMENTS: Record<PrintCollection["key"], PrintMomentKey[]> = {
  city: ["birthday", "anniversary", "wedding", "baby"],
  campus: ["graduation", "sports"],
  crew: ["friends", "sports", "wedding"],
  culture: ["birthday", "anniversary", "graduation", "friends", "baby"],
};

export const getPrintCollection = (key?: string | null) =>
  PRINT_COLLECTIONS.find((collection) => collection.key === key);

export interface PrintField {
  key: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  type?: "text" | "date" | "number" | "select";
  options?: string[];
}

export const MOMENT_FIELDS: Record<PrintMomentKey, PrintField[]> = {
  birthday: [
    { key: "name", label: "Name", placeholder: "e.g. Tadiwa", required: true },
    { key: "age", label: "Age", placeholder: "e.g. 25", type: "number" },
    { key: "date", label: "Birthday date", type: "date" },
    { key: "message", label: "Optional message", placeholder: "Short message" },
  ],
  anniversary: [
    { key: "name1", label: "Name 1", placeholder: "First name", required: true },
    { key: "name2", label: "Name 2", placeholder: "Second name", required: true },
    { key: "date", label: "Date", type: "date" },
    { key: "message", label: "Optional message", placeholder: "Short message" },
  ],
  wedding: [
    { key: "bride", label: "Bride name", placeholder: "Bride name" },
    { key: "groom", label: "Groom name", placeholder: "Groom name" },
    { key: "date", label: "Wedding date", type: "date" },
    {
      key: "role",
      label: "Role",
      type: "select",
      options: ["Bride", "Groom", "Bridesmaid", "Groomsman", "Guest", "Family"],
    },
  ],
  baby: [
    { key: "name", label: "Name", placeholder: "Name or family name" },
    { key: "date", label: "Date", type: "date" },
    {
      key: "role",
      label: "Role",
      type: "select",
      options: ["Mum-to-be", "Dad-to-be", "Newborn", "Family", "Guest"],
    },
    { key: "message", label: "Optional message", placeholder: "Short message" },
  ],
  graduation: [
    { key: "name", label: "Graduate name", placeholder: "Full name", required: true },
    { key: "programme", label: "Degree / programme", placeholder: "e.g. BSc Computer Science" },
    { key: "school", label: "University / school", placeholder: "School name" },
    { key: "year", label: "Graduation year", placeholder: "2027", type: "number" },
  ],
  friends: [
    { key: "group", label: "Group / crew name", placeholder: "e.g. The Squad", required: true },
    { key: "date", label: "Date / year", placeholder: "2026" },
    { key: "message", label: "Optional message", placeholder: "Short message" },
  ],
  sports: [
    { key: "team", label: "Team name", placeholder: "Team name", required: true },
    { key: "player", label: "Player name", placeholder: "Player name" },
    { key: "number", label: "Number", placeholder: "10", type: "number" },
    { key: "slogan", label: "Optional slogan", placeholder: "Short slogan" },
  ],
  other: [
    { key: "occasion", label: "Occasion", placeholder: "What's the moment?", required: true },
    { key: "message", label: "What should it say?", placeholder: "Wording / idea", required: true },
  ],
};

export const PRINT_TSHIRT_STYLES = ["Standard", "Oversized"] as const;
export const PRINT_TSHIRT_COLOURS = ["Black", "White", "Navy", "Sand"] as const;
export const PRINT_TSHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

export const DEFAULT_PRINT_CLOTH_TYPE = "100% Cotton";

export interface PrintGarmentType {
  key: string;
  name: string;
  description: string;
  /** Per-piece price adjustment in MWK. Admin-controlled. */
  priceAdjustmentMwk: number;
  sizes: string[];
  colours: string[];
  isActive: boolean;
  sortOrder: number;
}

export const FALLBACK_PRINT_GARMENT_TYPES: PrintGarmentType[] = [
  {
    key: "standard",
    name: "Standard",
    description: "Classic everyday fit with a clean shoulder and straight hem.",
    priceAdjustmentMwk: 0,
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    colours: ["Black", "White", "Navy", "Sand"],
    isActive: true,
    sortOrder: 10,
  },
  {
    key: "oversized",
    name: "Oversized",
    description: "Relaxed streetwear fit with dropped shoulders and extra room.",
    priceAdjustmentMwk: 0,
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    colours: ["Black", "White", "Navy", "Sand"],
    isActive: true,
    sortOrder: 20,
  },
];

export const getPrintGarmentTypes = (garments: PrintGarmentType[]) =>
  garments
    .filter((garment) => garment.isActive !== false)
    .sort((a, b) => a.sortOrder - b.sortOrder);

export function resolvePrintGarment(garments: PrintGarmentType[], key?: string) {
  const active = getPrintGarmentTypes(garments);
  if (active.length === 0) return FALLBACK_PRINT_GARMENT_TYPES[0];
  return active.find((garment) => garment.key === key) || active[0];
}

export interface PrintArea {
  key: string;
  label: string;
  description: string;
  widthIn: number;
  heightIn: number;
}

export const PRINT_AREAS: PrintArea[] = [
  {
    key: "front",
    label: "Front",
    description: "Full front print, 12 × 16 in. Best for bold statements and names.",
    widthIn: 12,
    heightIn: 16,
  },
  {
    key: "back",
    label: "Back",
    description: "Full back print, 12 × 16 in. Best for teams, events and large artwork.",
    widthIn: 12,
    heightIn: 16,
  },
  {
    key: "left-chest",
    label: "Left chest",
    description: "Small chest print, 4 × 4 in. Best for logos and minimal marks.",
    widthIn: 4,
    heightIn: 4,
  },
  {
    key: "sleeve",
    label: "Sleeve",
    description: "Sleeve hit, 3 × 3 in. Best for small slogans and numbers.",
    widthIn: 3,
    heightIn: 3,
  },
];

export const getPrintArea = (key?: string) =>
  PRINT_AREAS.find((area) => area.key === key) || PRINT_AREAS[0];

export function getPrintDpi(imageWidthPx: number, printWidthIn: number) {
  if (!imageWidthPx || !printWidthIn) return 0;
  return Math.round(imageWidthPx / printWidthIn);
}

export const FALLBACK_PRINT_CLOTH_TYPES = [
  "100% Cotton",
  "Organic Cotton",
  "Cotton Blend",
  "Polycotton Blend",
  "Polyester",
  "Fleece",
] as const;

export interface PrintMethod {
  key: string;
  name: string;
  description: string;
  /** Per-piece surcharge in MWK. Admin-controlled in Print Studio pricing. */
  priceAdjustmentMwk: number;
  productionDaysExtra: number;
  clothTypes: string[];
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
}

/**
 * Shape-only fallback used while the live methods load or if the request fails.
 * Prices stay at zero so the storefront never invents a price; the seeded
 * sb_print_methods table is the source of truth for surcharges.
 */
export const FALLBACK_PRINT_METHODS: PrintMethod[] = [
  {
    key: "organic",
    name: "Organic Print",
    description: "Water-based inks on cotton for a soft, breathable finish that ages well.",
    priceAdjustmentMwk: 0,
    productionDaysExtra: 0,
    clothTypes: ["100% Cotton", "Organic Cotton"],
    isDefault: true,
    isActive: true,
    sortOrder: 10,
  },
  {
    key: "dtf",
    name: "DTF",
    description: "Full-colour transfers for detailed artwork on cotton, blends and polyester.",
    priceAdjustmentMwk: 0,
    productionDaysExtra: 0,
    clothTypes: ["100% Cotton", "Organic Cotton", "Cotton Blend", "Polycotton Blend", "Polyester"],
    isDefault: false,
    isActive: true,
    sortOrder: 20,
  },
  {
    key: "dtg",
    name: "DTG",
    description: "Direct-to-garment printing with a smooth, soft finish on cotton and cotton blends.",
    priceAdjustmentMwk: 0,
    productionDaysExtra: 0,
    clothTypes: ["100% Cotton", "Organic Cotton", "Cotton Blend"],
    isDefault: false,
    isActive: true,
    sortOrder: 30,
  },
  {
    key: "embroidery",
    name: "Embroidery",
    description: "Stitched names, numbers and logos with a premium, durable texture.",
    priceAdjustmentMwk: 0,
    productionDaysExtra: 1,
    clothTypes: ["100% Cotton", "Cotton Blend", "Fleece"],
    isDefault: false,
    isActive: true,
    sortOrder: 40,
  },
  {
    key: "sublimation",
    name: "Sublimation",
    description: "All-over colour for polyester and high-poly blends. Not suitable for cotton.",
    priceAdjustmentMwk: 0,
    productionDaysExtra: 0,
    clothTypes: ["Polyester", "Polycotton Blend"],
    isDefault: false,
    isActive: true,
    sortOrder: 50,
  },
];

export function getPrintClothTypes(methods: PrintMethod[]) {
  const seen = new Set<string>();
  const clothTypes: string[] = [];
  for (const clothType of [DEFAULT_PRINT_CLOTH_TYPE, ...FALLBACK_PRINT_CLOTH_TYPES]) {
    if (!seen.has(clothType)) {
      seen.add(clothType);
      clothTypes.push(clothType);
    }
  }
  for (const method of methods) {
    for (const clothType of method.clothTypes || []) {
      if (clothType && !seen.has(clothType)) {
        seen.add(clothType);
        clothTypes.push(clothType);
      }
    }
  }
  return clothTypes;
}

export function getPrintMethodsForCloth(methods: PrintMethod[], clothType: string) {
  return methods
    .filter((method) => method.isActive !== false)
    .filter((method) => !method.clothTypes.length || method.clothTypes.includes(clothType))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function resolvePrintMethod(methods: PrintMethod[], clothType: string, key?: string) {
  const compatible = getPrintMethodsForCloth(methods, clothType);
  if (compatible.length === 0) return null;
  return compatible.find((method) => method.key === key)
    || compatible.find((method) => method.isDefault)
    || compatible[0];
}

export type PrintProductionStatus =
  | "awaiting_payment"
  | "payment_confirmed"
  | "design_confirmed"
  | "in_production"
  | "quality_check"
  | "ready"
  | "collected"
  | "delivered"
  | "completed";

export const PRINT_PRODUCTION_STEPS: { key: PrintProductionStatus; label: string }[] = [
  { key: "awaiting_payment", label: "Awaiting Payment" },
  { key: "payment_confirmed", label: "Payment Confirmed" },
  { key: "design_confirmed", label: "Design Confirmed" },
  { key: "in_production", label: "In Production" },
  { key: "quality_check", label: "Quality Check" },
  { key: "ready", label: "Ready" },
  { key: "collected", label: "Collected/Delivered" },
  { key: "completed", label: "Completed" },
];

export const PRINT_REQUEST_STATUSES = [
  "new",
  "reviewing",
  "quoted",
  "approved",
  "in_production",
  "completed",
  "declined",
] as const;

export type PrintRequestStatus = (typeof PRINT_REQUEST_STATUSES)[number];

export interface PrintPricingConfig {
  singleBasePriceMwk: number;
  blankTshirtCostMwk: number;
  printingCostMwk: number;
  designSetupFeeMwk: number;
  personalisationFeeMwk: number;
  rushFeeMwk: number;
  deliveryFeeMwk: number;
  groupDiscount5PlusPct: number;
  groupDiscount10PlusPct: number;
  groupDiscount20PlusPct: number;
  customDesignFeeMwk: number;
  artworkFeeMwk: number;
  productionDaysMin: number;
  productionDaysMax: number;
}

export const DEFAULT_PRINT_PRICING: PrintPricingConfig = {
  singleBasePriceMwk: 18000,
  blankTshirtCostMwk: 8000,
  printingCostMwk: 5000,
  designSetupFeeMwk: 0,
  personalisationFeeMwk: 0,
  rushFeeMwk: 5000,
  deliveryFeeMwk: 2500,
  groupDiscount5PlusPct: 5,
  groupDiscount10PlusPct: 10,
  groupDiscount20PlusPct: 15,
  customDesignFeeMwk: 5000,
  artworkFeeMwk: 0,
  productionDaysMin: 2,
  productionDaysMax: 4,
};

export function groupDiscountPct(quantity: number, pricing: PrintPricingConfig) {
  if (quantity >= 20) return pricing.groupDiscount20PlusPct;
  if (quantity >= 10) return pricing.groupDiscount10PlusPct;
  if (quantity >= 5) return pricing.groupDiscount5PlusPct;
  return 0;
}

export function calculatePrintUnitPrice(
  pricing: PrintPricingConfig,
  quantity: number,
  opts?: {
    rush?: boolean;
    custom?: boolean;
    baseOverride?: number | null;
    methodSurchargeMwk?: number;
    garmentSurchargeMwk?: number;
    artworkSurchargeMwk?: number;
  },
) {
  const base = opts?.baseOverride ?? pricing.singleBasePriceMwk;
  const discount = groupDiscountPct(quantity, pricing);
  const baseDiscounted = Math.round(base * (1 - discount / 100));
  const methodSurcharge = Math.max(0, opts?.methodSurchargeMwk ?? 0);
  const garmentSurcharge = Math.max(0, opts?.garmentSurchargeMwk ?? 0);
  const artworkSurcharge = Math.max(0, opts?.artworkSurchargeMwk ?? 0);
  const discounted = baseDiscounted + methodSurcharge + garmentSurcharge + artworkSurcharge;
  const customFeePerOrder = opts?.custom ? pricing.customDesignFeeMwk : 0;
  const rushFeePerOrder = opts?.rush ? pricing.rushFeeMwk : 0;
  // per-order fees spread across quantity for unit display; line total uses exact math below.
  const perUnit = discounted + Math.round((customFeePerOrder + rushFeePerOrder) / Math.max(quantity, 1));
  return {
    base,
    discount,
    baseDiscounted,
    methodSurcharge,
    garmentSurcharge,
    artworkSurcharge,
    discounted,
    perUnit,
  };
}

export function calculatePrintLineTotal(
  pricing: PrintPricingConfig,
  quantity: number,
  opts?: {
    rush?: boolean;
    custom?: boolean;
    baseOverride?: number | null;
    methodSurchargeMwk?: number;
    garmentSurchargeMwk?: number;
    artworkSurchargeMwk?: number;
  },
) {
  const { discounted } = calculatePrintUnitPrice(pricing, quantity, opts);
  const customFee = opts?.custom ? pricing.customDesignFeeMwk : 0;
  const rushFee = opts?.rush ? pricing.rushFeeMwk : 0;
  return discounted * quantity + customFee + rushFee;
}

export function estimateCompletionDate(
  eventDate: string | undefined,
  pricing: PrintPricingConfig,
  rush: boolean,
  productionDaysExtra = 0,
) {
  const start = new Date();
  const extraDays = Math.max(0, productionDaysExtra);
  const days = rush
    ? Math.max(1, pricing.productionDaysMin - 1 + extraDays)
    : pricing.productionDaysMax + extraDays;
  const est = new Date(start);
  est.setDate(est.getDate() + days);
  if (eventDate) {
    const event = new Date(eventDate);
    if (!Number.isNaN(event.getTime()) && event < est) return { ok: false, date: est };
  }
  return { ok: true, date: est };
}

export const buildPrintRequestRef = () => {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SBR-${stamp}-${suffix}`;
};

export const buildPrintShareToken = () => {
  const random = Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}${random}`;
};