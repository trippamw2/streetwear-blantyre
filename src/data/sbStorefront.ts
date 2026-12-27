import { WHATSAPP_NUMBER } from "@/lib/whatsapp";

export const SB_STOREFRONT_PAGES = [
  {
    key: "home",
    label: "Home",
    path: "/",
    description: "The full homepage: hero, categories, editorial, products, trust, and closing CTA.",
  },
  {
    key: "shop",
    label: "Shop",
    path: "/shop",
    description: "Marketing sections that appear below the product grid. The filter header stays dynamic.",
  },
  {
    key: "collections",
    label: "Collections",
    path: "/collections",
    description: "The collections page hero and any extra marketing sections.",
  },
  {
    key: "looks",
    label: "Looks",
    path: "/looks",
    description: "The looks page intro and the shoppable-looks explainer.",
  },
  {
    key: "stories",
    label: "Stories",
    path: "/editorial",
    description: "The Culture Journal page intro. Story cards come from the Stories module.",
  },
  {
    key: "lookbooks",
    label: "Lookbooks",
    path: "/lookbooks",
    description: "The lookbooks page intro. Lookbook cards come from the Lookbooks module.",
  },
  {
    key: "about",
    label: "About",
    path: "/about",
    description: "The full About page: hero, values, and the SB promise.",
  },
  {
    key: "contact",
    label: "Contact",
    path: "/contact",
    description: "The contact hero. WhatsApp, pickup, and delivery cards stay live.",
  },
] as const;

export type SbStorefrontPageKey = (typeof SB_STOREFRONT_PAGES)[number]["key"];

export type SbSectionType =
  | "hero"
  | "page_hero"
  | "page_intro"
  | "marquee"
  | "category_grid"
  | "editorial_split"
  | "product_grid"
  | "campaign_banner"
  | "trust_support"
  | "feature_columns"
  | "final_cta";

export type SbSectionItem = Record<string, string>;

export interface SbStorefrontSection {
  id: string;
  pageKey: string;
  sectionKey: string;
  sectionType: SbSectionType;
  eyebrow: string;
  heading: string;
  headingAccent: string;
  subheading: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  imageUrl: string;
  imageAlt: string;
  secondaryImageUrl: string;
  secondaryImageAlt: string;
  items: SbSectionItem[];
  settings: Record<string, unknown>;
  sortOrder: number;
  isActive: boolean;
}

export interface SbSectionItemField {
  key: string;
  label: string;
  type?: "text" | "textarea" | "image";
  placeholder?: string;
}

export interface SbSectionTypeDefinition {
  type: SbSectionType;
  label: string;
  description: string;
  imageLabel?: string;
  secondaryImageLabel?: string;
  itemLabel?: string;
  itemFields?: SbSectionItemField[];
  defaults?: Partial<SbStorefrontSection>;
}

const HOME_HERO = "/images/sb/home-menu.jpg";
const HOME_STREET = "/images/sb/home-street.jpg";
const LIFESTYLE = "/images/sb/blue-streetwear-squad.jpg";
const DETAIL = "/images/sb/urban-blue-style-duo.jpg";
const CAMPAIGN = "/images/sb/hero-campaign.jpg";
const LOOK_ONE = "/images/sb/look-01.jpg";
const STREET_CAMPAIGN = "/images/sb/street-campaign.jpg";

export const SB_SECTION_TYPES: SbSectionTypeDefinition[] = [
  {
    type: "hero",
    label: "Home hero",
    description: "Full-bleed image hero. Best used once at the top of the homepage.",
    imageLabel: "Hero image",
    itemLabel: "Trust points",
    itemFields: [{ key: "label", label: "Point" }],
  },
  {
    type: "page_hero",
    label: "Image page hero",
    description: "Dark image header for an interior page, with optional CTAs.",
    imageLabel: "Hero image",
    itemLabel: "Hero points",
    itemFields: [{ key: "label", label: "Point" }],
    defaults: { settings: { imageOpacity: 30, align: "left" } },
  },
  {
    type: "page_intro",
    label: "Light page intro",
    description: "Centered light header for a listing page.",
    itemLabel: "Intro points",
    itemFields: [{ key: "label", label: "Point" }],
    defaults: { settings: { variant: "centered" } },
  },
  {
    type: "marquee",
    label: "Scrolling marquee",
    description: "A thin scrolling strip of short labels.",
    itemLabel: "Marquee words",
    itemFields: [{ key: "label", label: "Word" }],
  },
  {
    type: "category_grid",
    label: "Category image grid",
    description: "Four-image wardrobe grid. Each card links to a shop category.",
    itemLabel: "Category cards",
    itemFields: [
      { key: "label", label: "Category name" },
      { key: "slug", label: "Shop category slug", placeholder: "t-shirts" },
      { key: "image", label: "Card image", type: "image" },
      { key: "caption", label: "Small caption", placeholder: "SB Clothing" },
      { key: "cta", label: "Card link label", placeholder: "Shop now" },
    ],
  },
  {
    type: "editorial_split",
    label: "Editorial split",
    description: "Large image beside a story block with a feature list.",
    imageLabel: "Story image",
    itemLabel: "Feature list",
    itemFields: [
      { key: "title", label: "Feature title" },
      { key: "copy", label: "Feature copy", type: "textarea" },
    ],
    defaults: { settings: { imageSide: "left" } },
  },
  {
    type: "product_grid",
    label: "Product grid",
    description: "Live SB products selected from the catalogue.",
    defaults: { settings: { source: "featured", limit: 8 } },
  },
  {
    type: "campaign_banner",
    label: "Campaign banner",
    description: "Wide image banner with headline, copy, and one CTA.",
    imageLabel: "Banner image",
    defaults: { settings: { overlay: "dark" } },
  },
  {
    type: "trust_support",
    label: "Trust and support",
    description: "Support rows, payment badges, two images, and real active reviews.",
    imageLabel: "First image",
    secondaryImageLabel: "Second image",
    itemLabel: "Support rows",
    itemFields: [
      { key: "label", label: "Label" },
      { key: "value", label: "Value", type: "textarea" },
    ],
    defaults: {
      settings: {
        showTestimonials: true,
        testimonialsEyebrow: "Real reviews",
        testimonialsHeading: "Worn by real people.",
        paymentBadges: ["PayChangu", "Airtel Money", "TNM Mpamba", "Visa/Mastercard"],
      },
    },
  },
  {
    type: "feature_columns",
    label: "Feature columns",
    description: "A header plus a row of short value cards.",
    itemLabel: "Feature cards",
    itemFields: [
      { key: "title", label: "Title" },
      { key: "copy", label: "Copy", type: "textarea" },
    ],
    defaults: { settings: { variant: "centered" } },
  },
  {
    type: "final_cta",
    label: "Closing call to action",
    description: "Dark closing band with up to two buttons.",
    itemLabel: "Closing points",
    itemFields: [{ key: "label", label: "Point" }],
  },
];

export const SB_SECTION_TYPE_MAP = SB_SECTION_TYPES.reduce(
  (map, definition) => {
    map[definition.type] = definition;
    return map;
  },
  {} as Record<SbSectionType, SbSectionTypeDefinition>,
);

const section = (
  pageKey: SbStorefrontPageKey,
  sectionKey: string,
  sectionType: SbSectionType,
  sortOrder: number,
  values: Partial<SbStorefrontSection> = {},
): SbStorefrontSection => ({
  id: `default-${pageKey}-${sectionKey}`,
  pageKey,
  sectionKey,
  sectionType,
  eyebrow: "",
  heading: "",
  headingAccent: "",
  subheading: "",
  body: "",
  ctaLabel: "",
  ctaHref: "",
  secondaryCtaLabel: "",
  secondaryCtaHref: "",
  imageUrl: "",
  imageAlt: "",
  secondaryImageUrl: "",
  secondaryImageAlt: "",
  items: [],
  settings: {},
  sortOrder,
  isActive: true,
  ...values,
});

const homeDefaults: SbStorefrontSection[] = [
  section("home", "hero", "hero", 10, {
    eyebrow: "Streetwear Blantyre by Onlinegy",
    heading: "Built for the",
    headingAccent: "youth on the move.",
    subheading:
      "Streetwear for Malawi's youth. Fresh fits for campus, town, and every day. Order on your phone and get delivery across Malawi.",
    ctaLabel: "Shop the drop",
    ctaHref: "/shop",
    secondaryCtaLabel: "New arrivals",
    secondaryCtaHref: "/shop?sort=new",
    imageUrl: "/images/sb/hero-streetwear.mp4",
    imageAlt: "Young people wearing SB streetwear in Malawi",
    secondaryImageUrl: "",
    secondaryImageAlt: "",
    items: [
      { label: "Made for youth culture" },
      { label: "PayChangu / mobile money" },
      { label: "Delivery across Malawi" },
    ],
  }),
  section("home", "marquee", "marquee", 20, {
    items: [
      "Streetwear",
      "Youth Culture",
      "Blantyre",
      "Tees",
      "Vests",
      "Shirts",
      "Shorts",
      "Your Style",
    ].map((label) => ({ label })),
  }),
  section("home", "editorial-split", "editorial_split", 50, {
    eyebrow: "The SB vibe",
    heading: "Real streetwear.",
    headingAccent: "Real life.",
    body: "Clean streetwear for class, city, and weekends.",
    ctaLabel: "About SB",
    ctaHref: "/about",
    imageUrl: "/images/sb/sb-vibe-urban-trio.jpg",
    imageAlt: "Young people in SB streetwear",
    items: [
      { title: "Made to stand out", copy: "Simple street confidence." },
      { title: "Easy to style", copy: "Mix it your way." },
      { title: "Easy to cop", copy: "Order on your phone. Delivery across Malawi." },
    ],
  }),
  section("home", "category-grid", "category_grid", 30, {
    eyebrow: "Shop by category",
    heading: "What are you wearing?",
    ctaLabel: "Shop all",
    ctaHref: "/shop",
    items: [
      {
        label: "T Shirts",
        slug: "t-shirts",
        image: HOME_STREET,
        caption: "SB Clothing",
        cta: "Shop now",
      },
      {
        label: "Vests",
        slug: "vests",
        image: "/images/sb/vests-urban-cool-portrait.jpg",
        caption: "SB Clothing",
        cta: "Shop now",
      },
      {
        label: "Shirts",
        slug: "short-sleeve-shirts",
        image: "/images/sb/shirts-streetwear-portrait.jpg",
        caption: "SB Clothing",
        cta: "Shop now",
      },
      {
        label: "Shorts",
        slug: "shorts",
        image: "/images/sb/shorts-urban-serenity-look.jpg",
        caption: "SB Clothing",
        cta: "Shop now",
      },
    ],
  }),
  section("home", "product-grid", "product_grid", 40, {
    eyebrow: "Fresh picks",
    heading: "Ready to wear.",
    ctaLabel: "Shop all",
    ctaHref: "/shop",
    settings: { source: "all", limit: 8 },
  }),
  section("home", "campaign-banner", "campaign_banner", 60, {
    eyebrow: "For the next generation",
    heading: "Wear your confidence.",
    body: "Campus. Town. Weekend. Show up in SB.",
    ctaLabel: "Shop the collection",
    ctaHref: "/shop",
    imageUrl: "/images/sb/campaign-urban-crew.jpg",
    imageAlt: "Young people in urban streetwear",
  }),
  section("home", "trust-support", "trust_support", 70, {
    eyebrow: "Why shop SB",
    heading: "Real drip. Real support.",
    body:
      "Real SB pieces, clear delivery, and real people on WhatsApp when you need help.",
    imageUrl: "/images/sb/trust-skater-reel.jpg",
    imageAlt: "Young person in urban streetwear",
    secondaryImageUrl: "/images/sb/trust-portrait-reel.jpg",
    secondaryImageAlt: "Urban streetwear portrait",
    items: [
      { label: "WhatsApp help", value: WHATSAPP_NUMBER + " (real support before and after order)" },
      { label: "Delivery", value: "Blantyre 1 to 3 days. Other Malawi areas 3 to 5 working days. Free delivery on orders over MWK 50,000." },
      { label: "Payments", value: "PayChangu: Airtel Money, TNM Mpamba, Visa/Mastercard." },
      { label: "Returns & cover", value: "14-day size exchange on eligible items. 30-day quality cover for faults." },
    ],
    settings: {
      showTestimonials: true,
      testimonialsEyebrow: "Real reviews",
      testimonialsHeading: "Worn by real people.",
      paymentBadges: ["PayChangu", "Airtel Money", "TNM Mpamba", "Visa/Mastercard"],
    },
  }),
  section("home", "final-cta", "final_cta", 80, {
    eyebrow: "SB Print Studio",
    heading: "Wear where you belong.",
    headingAccent: "",
    subheading: "Your city. Your campus. Your crew. Your culture. Put what represents you on a tee worth wearing.",
    ctaLabel: "Create Your Tee",
    ctaHref: "/print-studio",
    secondaryCtaLabel: "Group orders. Rush production. Secure checkout.",
    secondaryCtaHref: "",
    imageUrl: "/images/sb/final-cta-graphic-tees.jpg",
    imageAlt: "SB graphic tees streetwear",
  }),
];

const collectionsDefaults: SbStorefrontSection[] = [
  section("collections", "hero", "page_hero", 10, {
    eyebrow: "Curated with care",
    heading: "Collections",
    headingAccent: "& drops.",
    subheading:
      "Clothes that go well together. Shop full collections and limited drops.",
    ctaLabel: "Explore collections",
    ctaHref: "#collections",
    secondaryCtaLabel: "Shop all",
    secondaryCtaHref: "/shop",
    imageUrl: HOME_STREET,
    imageAlt: "SB collections campaign",
    settings: { imageOpacity: 30, align: "left" },
  }),
];

const looksDefaults: SbStorefrontSection[] = [
  section("looks", "intro", "page_intro", 10, {
    eyebrow: "Styled with intention",
    heading: "Looks",
    subheading:
      "Full fits for everyday urban life. Every look is built from pieces you can wear, style your way, and shop right now.",
    settings: { variant: "centered" },
  }),
  section("looks", "shoppable", "feature_columns", 90, {
    eyebrow: "Shop the story",
    heading: "Every look is shoppable",
    body:
      "Nothing here is just for the camera. Open any look to see the exact pieces, why each one is in the edit, and add your favourites straight to the bag.",
    ctaLabel: "Shop all",
    ctaHref: "/shop",
    items: [
      { title: "Real pieces", copy: "Every item is real and ready to buy." },
      { title: "Add to bag", copy: "Pick only what you want." },
      { title: "Easy styling", copy: "See how to wear it." },
    ],
    settings: { variant: "centered" },
  }),
];

const storiesDefaults: SbStorefrontSection[] = [
  section("stories", "intro", "page_intro", 10, {
    eyebrow: "Publication",
    heading: "The Culture Journal",
    subheading:
      "Stories, style notes, and community moments from SB. Inspiration for campus days, city moves, creative energy, and weekend life.",
    settings: { variant: "centered" },
  }),
];

const lookbooksDefaults: SbStorefrontSection[] = [
  section("lookbooks", "intro", "page_intro", 10, {
    eyebrow: "Collections",
    heading: "Lookbooks",
    subheading: "Curated collections. Editorial vision. The culture, styled.",
    settings: { variant: "centered" },
  }),
];

const aboutDefaults: SbStorefrontSection[] = [
  section("about", "hero", "page_hero", 10, {
    eyebrow: "About SB",
    heading: "Made for the",
    headingAccent: "young and bold.",
    subheading:
      "SB is a Blantyre streetwear brand for the youth. We make tees, vests, shirts, and shorts that feel good, look clean, and fit real life in Malawi.",
    ctaLabel: "Shop the collection",
    ctaHref: "/shop",
    secondaryCtaLabel: "Chat with us",
    secondaryCtaHref: "/contact",
    imageUrl: DETAIL,
    imageAlt: "SB streetwear in everyday life",
    settings: { imageOpacity: 35, align: "left" },
  }),
  section("about", "values", "feature_columns", 20, {
    eyebrow: "What we stand for",
    heading: "Built for youth culture.",
    body:
      "Streetwear should feel easy, look sharp, and move with you from class to the city to the weekend.",
    items: [
      { title: "Youth-first style", copy: "Made for the next generation in Malawi." },
      { title: "Everyday essentials", copy: "Tees, vests, shirts, and shorts you can actually live in." },
      { title: "Street confidence", copy: "Clean looks that stand out without trying too hard." },
      { title: "For your everyday", copy: "Campus, town, content, and weekends." },
    ],
    settings: { variant: "split" },
  }),
  section("about", "promise", "editorial_split", 30, {
    eyebrow: "The SB promise",
    heading: "Look good. Move easy.",
    body:
      "We keep it simple: real streetwear, easy ordering, and delivery across Malawi so you can focus on showing up.",
    ctaLabel: "Shop now",
    ctaHref: "/shop",
    imageUrl: LIFESTYLE,
    imageAlt: "Young people in SB streetwear",
    items: [],
  }),
];

const contactDefaults: SbStorefrontSection[] = [
  section("contact", "hero", "page_hero", 10, {
    eyebrow: "Contact SB",
    heading: "Need help?",
    subheading:
      "Ask about size, stock, delivery, or your order. We reply fast on WhatsApp.",
    imageUrl: STREET_CAMPAIGN,
    imageAlt: "SB streetwear",
    items: [],
    settings: { imageOpacity: 25, align: "left" },
  }),
];

const DEFAULTS: Record<SbStorefrontPageKey, SbStorefrontSection[]> = {
  home: homeDefaults,
  shop: [],
  collections: collectionsDefaults,
  looks: looksDefaults,
  stories: storiesDefaults,
  lookbooks: lookbooksDefaults,
  about: aboutDefaults,
  contact: contactDefaults,
};

export function defaultSectionsForPage(pageKey: string): SbStorefrontSection[] {
  return (DEFAULTS[pageKey as SbStorefrontPageKey] || []).map((entry) => ({
    ...entry,
    settings: { ...entry.settings },
    items: entry.items.map((item) => ({ ...item })),
  }));
}

export function isHeaderSection(sectionType: SbSectionType) {
  return sectionType === "page_hero" || sectionType === "page_intro";
}

export function newSection(
  pageKey: string,
  sectionType: SbSectionType,
  sortOrder: number,
): SbStorefrontSection {
  const definition = SB_SECTION_TYPE_MAP[sectionType];
  const suffix = `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  return {
    id: "",
    pageKey,
    sectionKey: `${sectionType}-${suffix}`,
    sectionType,
    eyebrow: "",
    heading: "",
    headingAccent: "",
    subheading: "",
    body: "",
    ctaLabel: "",
    ctaHref: "",
    secondaryCtaLabel: "",
    secondaryCtaHref: "",
    imageUrl: "",
    imageAlt: "",
    secondaryImageUrl: "",
    secondaryImageAlt: "",
    items: [],
    settings: { ...(definition?.defaults?.settings || {}) },
    sortOrder,
    isActive: true,
  };
}

const toText = (value: unknown) => (typeof value === "string" ? value : "");

const toStringArray = (value: unknown) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => {
      if (typeof entry === "string") return entry;
      if (entry && typeof entry === "object" && "label" in entry) {
        return String((entry as { label?: unknown }).label || "");
      }
      return "";
    })
    .filter(Boolean);
};

export function normalizeSettings(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function normalizeItems(value: unknown): SbSectionItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => {
      if (typeof entry === "string") return { label: entry };
      if (!entry || typeof entry !== "object") return null;
      return Object.fromEntries(
        Object.entries(entry as Record<string, unknown>).map(([key, raw]) => [
          key,
          raw == null ? "" : String(raw),
        ]),
      ) as SbSectionItem;
    })
    .filter((entry): entry is SbSectionItem => Boolean(entry));
}

export function mapStorefrontRow(row: Record<string, unknown>): SbStorefrontSection {
  return {
    id: toText(row.id),
    pageKey: toText(row.page_key),
    sectionKey: toText(row.section_key),
    sectionType: (toText(row.section_type) || "page_intro") as SbSectionType,
    eyebrow: toText(row.eyebrow),
    heading: toText(row.heading),
    headingAccent: toText(row.heading_accent),
    subheading: toText(row.subheading),
    body: toText(row.body),
    ctaLabel: toText(row.cta_label),
    ctaHref: toText(row.cta_href),
    secondaryCtaLabel: toText(row.secondary_cta_label),
    secondaryCtaHref: toText(row.secondary_cta_href),
    imageUrl: toText(row.image_url),
    imageAlt: toText(row.image_alt),
    secondaryImageUrl: toText(row.secondary_image_url),
    secondaryImageAlt: toText(row.secondary_image_alt),
    items: normalizeItems(row.items),
    settings: normalizeSettings(row.settings),
    sortOrder: Number(row.sort_order || 0),
    isActive: row.is_active !== false,
  };
}

export function settingString(
  settings: Record<string, unknown>,
  key: string,
  fallback = "",
): string {
  const value = settings[key];
  return typeof value === "string" ? value : fallback;
}

export function settingNumber(
  settings: Record<string, unknown>,
  key: string,
  fallback: number,
): number {
  const value = Number(settings[key]);
  return Number.isFinite(value) ? value : fallback;
}

export function settingBoolean(
  settings: Record<string, unknown>,
  key: string,
  fallback = false,
): boolean {
  const value = settings[key];
  return typeof value === "boolean" ? value : fallback;
}

export function settingStringArray(
  settings: Record<string, unknown>,
  key: string,
  fallback: string[] = [],
): string[] {
  const value = settings[key];
  if (Array.isArray(value)) return toStringArray(value);
  if (typeof value === "string") {
    return value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
  return fallback;
}
