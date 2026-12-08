import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  Compass,
  Heart,
  Layers,
  MessageCircle,
  Shirt,
  ShoppingBag,
  Star,
} from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { useTestimonials } from "@/hooks/useTestimonials";
import { useSbStorefrontSections } from "@/hooks/useSbStorefront";
import {
  isHeaderSection,
  settingBoolean,
  settingNumber,
  settingString,
  settingStringArray,
  type SbSectionItem,
  type SbStorefrontSection,
} from "@/data/sbStorefront";

const WHATSAPP_NUMBER = "+265 884 565 963";
const WHATSAPP_LINK = "https://wa.me/265884565963";

const isExternalHref = (href: string) =>
  /^https?:\/\//i.test(href) || href.startsWith("#") || href.startsWith("mailto:");

const SectionLink = ({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) => {
  if (!href) return <>{children}</>;
  if (isExternalHref(href)) {
    return (
      <a
        href={href}
        className={className}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
      >
        {children}
      </a>
    );
  }
  return (
    <Link to={href} className={className}>
      {children}
    </Link>
  );
};

const imageSource = (section: SbStorefrontSection, fallback = "") =>
  section.imageUrl || fallback;

const itemText = (item: SbSectionItem, key: string) => item[key] || "";

const ProductGrid = ({ section }: { section: SbStorefrontSection }) => {
  const { products, loading } = useProducts();
  const source = settingString(section.settings, "source", "featured");
  const limit = Math.max(1, Math.min(24, settingNumber(section.settings, "limit", 8)));

  let selected = products;
  if (source === "featured") {
    const featured = products.filter(
      (product) => product.is_featured || product.is_new_arrival || product.is_best_seller,
    );
    selected = featured.length > 0 ? featured : products;
  } else if (source === "new") {
    const fresh = products.filter((product) => product.is_new_arrival);
    selected = fresh.length > 0 ? fresh : products;
  } else if (source === "best") {
    const best = products.filter((product) => product.is_best_seller);
    selected = best.length > 0 ? best : products;
  }

  const visible = selected.slice(0, limit);

  return (
    <section className="container py-16 sm:py-24">
      <div className="mb-10 flex flex-col gap-4 sm:mb-14 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {section.eyebrow && (
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
              {section.eyebrow}
            </p>
          )}
          <h2 className="mt-3 font-display text-4xl font-extrabold leading-[0.92] tracking-[-0.03em] text-[#0a0a0a] sm:text-6xl">
            {section.heading}
          </h2>
        </div>
        {section.ctaLabel && section.ctaHref && (
          <SectionLink
            href={section.ctaHref}
            className="group inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a]"
          >
            {section.ctaLabel}{" "}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </SectionLink>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
          {Array.from({ length: Math.min(limit, 8) }).map((_, index) => (
            <div key={index} className="aspect-[3/4] animate-pulse bg-gray-100" />
          ))}
        </div>
      ) : visible.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
          {visible.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </div>
      ) : (
        <div className="border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <p className="font-display text-2xl font-bold text-gray-900">
            New pieces are landing soon.
          </p>
          <p className="mt-2 text-sm text-gray-600">
            Explore the full collection in the meantime.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex h-12 items-center justify-center bg-primary px-8 text-[12px] font-bold uppercase tracking-[0.14em] text-white hover:bg-[#0b1f3d]"
          >
            Browse shop
          </Link>
        </div>
      )}
    </section>
  );
};

const TrustSupport = ({ section }: { section: SbStorefrontSection }) => {
  const { testimonials } = useTestimonials(4);
  const badges = settingStringArray(section.settings, "paymentBadges", [
    "PayChangu",
    "Airtel Money",
    "TNM Mpamba",
    "Visa/Mastercard",
  ]);
  const showTestimonials = settingBoolean(section.settings, "showTestimonials", true);

  return (
    <section className="border-b border-black/[0.06] bg-[#f6f6f4]">
      <div className="container py-16 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-16">
          <div>
            {section.eyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
                {section.eyebrow}
              </p>
            )}
            <h2 className="mt-4 font-display text-4xl font-extrabold leading-[0.92] tracking-[-0.03em] text-[#0a0a0a] sm:text-5xl text-balance">
              {section.heading}
            </h2>
            {section.body && (
              <p className="mt-5 max-w-md text-base leading-relaxed text-gray-600">
                {section.body}
              </p>
            )}

            {section.items.length > 0 && (
              <div className="mt-8 grid gap-0 border-t border-black/10">
                {section.items.map((row, index) => (
                  <div
                    key={`${row.label}-${index}`}
                    className="grid grid-cols-[140px_1fr] gap-4 border-b border-black/10 py-4 sm:grid-cols-[180px_1fr]"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gray-500">
                      {itemText(row, "label")}
                    </p>
                    <p className="text-sm font-medium text-[#0a0a0a]">
                      {itemText(row, "value")}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {badges.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {badges.map((badge) => (
                  <span
                    key={badge}
                    className="border border-black/10 bg-white px-3 py-1.5 text-[11px] font-semibold text-gray-700"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            )}

            <a
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp {WHATSAPP_NUMBER}
            </a>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="overflow-hidden bg-[#f0f0ee]">
              {section.imageUrl ? (
                <img
                  src={section.imageUrl}
                  alt={section.imageAlt || ""}
                  className="h-full min-h-[260px] w-full object-cover object-top sm:min-h-[360px]"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="min-h-[260px] w-full bg-[#e7e7e4] sm:min-h-[360px]" />
              )}
            </div>
            <div className="overflow-hidden bg-[#f0f0ee]">
              {section.secondaryImageUrl ? (
                <img
                  src={section.secondaryImageUrl}
                  alt={section.secondaryImageAlt || ""}
                  className="h-full min-h-[260px] w-full object-cover object-top sm:min-h-[360px]"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="min-h-[260px] w-full bg-[#e7e7e4] sm:min-h-[360px]" />
              )}
            </div>
          </div>
        </div>

        {showTestimonials && testimonials.length > 0 && (
          <div className="mt-16 border-t border-black/10 pt-14">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
              {settingString(section.settings, "testimonialsEyebrow", "Real reviews")}
            </p>
            <h3 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#0a0a0a] sm:text-4xl">
              {settingString(
                section.settings,
                "testimonialsHeading",
                "Worn by real people.",
              )}
            </h3>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {testimonials.map((testimonial) => (
                <div key={testimonial.id} className="bg-white p-5">
                  <div className="flex gap-0.5 text-[#0a0a0a]">
                    {Array.from({
                      length: Math.max(1, Math.min(5, Math.round(testimonial.rating))),
                    }).map((_, index) => (
                      <Star key={index} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-gray-700">
                    "{testimonial.message}"
                  </p>
                  <div className="mt-5 flex items-center gap-3 border-t border-black/[0.06] pt-4">
                    {testimonial.image ? (
                      <img
                        src={testimonial.image}
                        alt={testimonial.name}
                        className="h-9 w-9 rounded-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {testimonial.name.slice(0, 1)}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{testimonial.name}</p>
                      <p className="text-xs text-gray-500">{testimonial.role || "SB customer"}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

const FeatureColumns = ({ section }: { section: SbStorefrontSection }) => {
  const variant = settingString(section.settings, "variant", "centered");
  const icons =
    variant === "split"
      ? [BadgeCheck, Layers, Compass, Heart]
      : [Shirt, ShoppingBag, BadgeCheck];

  if (variant === "split") {
    return (
      <section className="container py-16 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            {section.eyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
                {section.eyebrow}
              </p>
            )}
            <h2 className="mt-3 font-display text-4xl font-extrabold leading-[0.92] tracking-[-0.03em] text-[#0a0a0a] sm:text-5xl text-balance">
              {section.heading}
            </h2>
            {section.body && (
              <p className="mt-5 max-w-md text-base leading-relaxed text-gray-600">
                {section.body}
              </p>
            )}
            {section.ctaLabel && section.ctaHref && (
              <SectionLink
                href={section.ctaHref}
                className="mt-8 inline-flex h-12 items-center justify-center gap-2 bg-[#141414] px-8 text-[12px] font-bold uppercase tracking-[0.14em] text-white transition-all duration-300 hover:bg-primary"
              >
                {section.ctaLabel} <ArrowRight className="h-4 w-4" />
              </SectionLink>
            )}
          </div>
          <div className="grid gap-px bg-black/10 sm:grid-cols-2">
            {section.items.map((item, index) => {
              const Icon = icons[index % icons.length];
              return (
                <div key={`${item.title}-${index}`} className="bg-[#fbfbfc] p-6 sm:p-8">
                  <Icon className="h-5 w-5 text-primary" />
                  <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-[#0a0a0a]">
                    {itemText(item, "title")}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">
                    {itemText(item, "copy")}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="border-t border-gray-200 bg-gray-50 py-14 sm:py-20">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center">
          {section.eyebrow && (
            <p className="eyebrow mb-3 text-primary">{section.eyebrow}</p>
          )}
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-gray-950 sm:text-4xl">
            {section.heading}
          </h2>
          {section.body && (
            <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:text-base">
              {section.body}
            </p>
          )}
          {section.ctaLabel && section.ctaHref && (
            <SectionLink
              href={section.ctaHref}
              className="mt-7 inline-flex h-12 items-center justify-center gap-2 bg-primary px-8 text-[12px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#0b1f3d]"
            >
              {section.ctaLabel} <ArrowRight className="h-4 w-4" />
            </SectionLink>
          )}
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-3 sm:gap-6">
          {section.items.map((item, index) => {
            const Icon = icons[index % icons.length];
            return (
              <div
                key={`${item.title}-${index}`}
                className="rounded-2xl border border-gray-200 bg-white p-5"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold tracking-tight text-gray-950">
                  {itemText(item, "title")}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  {itemText(item, "copy")}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

function SectionRenderer({ section }: { section: SbStorefrontSection }) {
  switch (section.sectionType) {
    case "hero":
      return (
        <section className="relative isolate min-h-[78svh] overflow-hidden bg-[#0a0a0a] sm:min-h-[88svh]">
          <div className="absolute inset-0 bg-[#0a0a0a]">
            {section.imageUrl && (
              <img
                src={imageSource(section)}
                alt={section.imageAlt || ""}
                className="h-full w-full object-cover object-[center_20%]"
                loading="eager"
                fetchPriority="high"
                decoding="async"
              />
            )}
          </div>
          <div className="sb-hero-overlay absolute inset-0" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_80%,rgba(16,44,84,0.35),transparent_55%)]" />

          <div className="container relative flex min-h-[78svh] flex-col justify-end pb-10 pt-28 sm:min-h-[88svh] sm:pb-16 sm:pt-32 lg:pb-20">
            {section.eyebrow && (
              <p className="sb-rise mb-5 inline-flex w-fit items-center gap-2 border border-white/25 bg-black/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.28em] text-white/90 backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-white" /> {section.eyebrow}
              </p>
            )}

            <h1
              className="sb-rise max-w-4xl font-display text-[clamp(3rem,11vw,8.5rem)] font-extrabold leading-[0.86] tracking-[-0.04em] text-white"
              style={{ animationDelay: "80ms" }}
            >
              {section.heading}
              {section.headingAccent && (
                <span className="block text-white/70">{section.headingAccent}</span>
              )}
            </h1>

            {section.subheading && (
              <p
                className="sb-rise mt-5 max-w-md text-[15px] leading-relaxed text-white/80 sm:text-lg"
                style={{ animationDelay: "160ms" }}
              >
                {section.subheading}
              </p>
            )}

            {(section.ctaLabel || section.secondaryCtaLabel) && (
              <div
                className="sb-rise mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
                style={{ animationDelay: "240ms" }}
              >
                {section.ctaLabel && section.ctaHref && (
                  <SectionLink
                    href={section.ctaHref}
                    className="inline-flex h-13 items-center justify-center gap-2 bg-white px-8 py-4 text-[12px] font-bold uppercase tracking-[0.16em] text-[#0a0a0a] transition-all duration-300 hover:bg-primary hover:text-white"
                  >
                    {section.ctaLabel} <ArrowRight className="h-4 w-4" />
                  </SectionLink>
                )}
                {section.secondaryCtaLabel && section.secondaryCtaHref && (
                  <SectionLink
                    href={section.secondaryCtaHref}
                    className="inline-flex h-13 items-center justify-center gap-2 border border-white/35 px-8 py-4 text-[12px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur-sm transition-all duration-300 hover:border-white hover:bg-white/10"
                  >
                    {section.secondaryCtaLabel}
                  </SectionLink>
                )}
              </div>
            )}

            {section.items.length > 0 && (
              <div
                className="sb-rise mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/15 pt-6 text-[11px] font-medium uppercase tracking-[0.14em] text-white/65"
                style={{ animationDelay: "320ms" }}
              >
                {section.items.map((item, index) => (
                  <span key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-white/80" /> {itemText(item, "label")}
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      );

    case "page_hero": {
      const opacity = Math.max(
        0,
        Math.min(100, settingNumber(section.settings, "imageOpacity", 30)),
      );
      return (
        <section className="relative overflow-hidden border-b border-black/[0.06] bg-[#0a0a0a] text-white">
          <div className="absolute inset-0">
            {section.imageUrl && (
              <img
                src={imageSource(section)}
                alt={section.imageAlt || ""}
                className="h-full w-full object-cover object-top"
                style={{ opacity: opacity / 100 }}
                loading="eager"
                fetchPriority="high"
                decoding="async"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/75 to-black/35" />
          </div>
          <div className="container relative py-20 sm:py-28 lg:py-32">
            {section.eyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/60">
                {section.eyebrow}
              </p>
            )}
            <h1 className="mt-4 max-w-4xl font-display text-4xl font-extrabold leading-[0.9] tracking-[-0.03em] text-balance sm:text-6xl lg:text-7xl">
              {section.heading}
              {section.headingAccent && (
                <span className="text-white/45"> {section.headingAccent}</span>
              )}
            </h1>
            {section.subheading && (
              <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
                {section.subheading}
              </p>
            )}
            {(section.ctaLabel || section.secondaryCtaLabel) && (
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                {section.ctaLabel && section.ctaHref && (
                  <SectionLink
                    href={section.ctaHref}
                    className="inline-flex h-13 items-center justify-center gap-2 bg-white px-8 py-4 text-[12px] font-bold uppercase tracking-[0.16em] text-[#0a0a0a] transition-all duration-300 hover:bg-primary hover:text-white"
                  >
                    {section.ctaLabel}
                  </SectionLink>
                )}
                {section.secondaryCtaLabel && section.secondaryCtaHref && (
                  <SectionLink
                    href={section.secondaryCtaHref}
                    className="inline-flex h-13 items-center justify-center gap-2 border border-white/25 px-8 py-4 text-[12px] font-bold uppercase tracking-[0.16em] text-white transition-all duration-300 hover:border-white hover:bg-white/10"
                  >
                    {section.secondaryCtaLabel} <ArrowRight className="h-4 w-4" />
                  </SectionLink>
                )}
              </div>
            )}
          </div>
        </section>
      );
    }

    case "page_intro":
      return (
        <section className="border-b border-gray-200 bg-gray-50">
          <div className="container py-16 text-center sm:py-24">
            <div className="mx-auto max-w-2xl space-y-5">
              {section.eyebrow && (
                <span className="eyebrow inline-block rounded-full border border-gray-300 bg-white px-4 py-1.5 text-primary">
                  {section.eyebrow}
                </span>
              )}
              <h1 className="font-display text-4xl font-extrabold tracking-tight text-gray-950 sm:text-5xl lg:text-6xl">
                {section.heading}
                {section.headingAccent && (
                  <span className="text-gray-400"> {section.headingAccent}</span>
                )}
              </h1>
              {section.subheading && (
                <p className="mx-auto max-w-lg text-sm leading-relaxed text-gray-600 sm:text-base">
                  {section.subheading}
                </p>
              )}
              {(section.ctaLabel || section.secondaryCtaLabel) && (
                <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
                  {section.ctaLabel && section.ctaHref && (
                    <SectionLink
                      href={section.ctaHref}
                      className="inline-flex h-12 items-center justify-center gap-2 bg-primary px-7 text-[12px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#0b1f3d]"
                    >
                      {section.ctaLabel}
                    </SectionLink>
                  )}
                  {section.secondaryCtaLabel && section.secondaryCtaHref && (
                    <SectionLink
                      href={section.secondaryCtaHref}
                      className="inline-flex h-12 items-center justify-center gap-2 border border-gray-300 bg-white px-7 text-[12px] font-bold uppercase tracking-[0.14em] text-gray-900 transition-colors hover:border-primary hover:text-primary"
                    >
                      {section.secondaryCtaLabel}
                    </SectionLink>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      );

    case "marquee":
      return (
        <div className="overflow-hidden border-b border-black/10 bg-[#0a0a0a] py-4 text-white">
          <div className="flex w-max animate-marquee whitespace-nowrap">
            {[
              ...section.items,
              ...section.items,
              ...section.items,
              ...section.items,
            ].map((item, index) => (
              <span
                key={`${item.label}-${index}`}
                className="mx-5 inline-flex items-center gap-5 text-[11px] font-bold uppercase tracking-[0.28em] text-white/85 sm:mx-7 sm:text-xs"
              >
                {itemText(item, "label")}{" "}
                <span className="h-1 w-1 rounded-full bg-primary" />
              </span>
            ))}
          </div>
        </div>
      );

    case "category_grid":
      return (
        <section className="container py-16 sm:py-24">
          <div className="mb-10 flex flex-col gap-4 sm:mb-14 sm:flex-row sm:items-end sm:justify-between">
            <div>
              {section.eyebrow && (
                <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
                  {section.eyebrow}
                </p>
              )}
              <h2 className="mt-3 max-w-2xl font-display text-4xl font-extrabold leading-[0.92] tracking-[-0.03em] text-[#0a0a0a] text-balance sm:text-6xl">
                {section.heading}
              </h2>
            </div>
            {section.ctaLabel && section.ctaHref && (
              <SectionLink
                href={section.ctaHref}
                className="group inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a]"
              >
                {section.ctaLabel}{" "}
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </SectionLink>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
            {section.items.map((item, index) => (
              <div
                key={`${item.slug}-${index}`}
                className="sb-rise"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <Link
                  to={`/shop?category=${item.slug}`}
                  className="group relative block overflow-hidden bg-[#f0f0ee]"
                >
                  <div className="aspect-[3/4] overflow-hidden bg-[#f0f0ee]">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.label}
                        className="h-full w-full object-cover object-top transition-transform duration-[900ms] ease-out group-hover:scale-[1.02]"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div className="h-full w-full bg-[#e7e7e4]" />
                    )}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/5 transition-opacity duration-500 group-hover:from-black/80" />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                    <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-white/60">
                      {item.caption || "SB Clothing"}
                    </p>
                    <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-[1.7rem]">
                      {item.label}
                    </h3>
                    <span className="mt-4 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-white/85 transition-all group-hover:gap-3 group-hover:text-white">
                      {item.cta || "Shop now"} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </section>
      );

    case "editorial_split":
      return (
        <section className="border-y border-black/[0.06] bg-white">
          <div className="grid lg:grid-cols-2">
            <div className="relative min-h-[340px] overflow-hidden bg-[#111] sm:min-h-[480px] lg:min-h-[720px]">
              {section.imageUrl ? (
                <img
                  src={section.imageUrl}
                  alt={section.imageAlt || ""}
                  className="absolute inset-0 h-full w-full object-cover object-top"
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="absolute inset-0 bg-[#111]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-transparent" />
            </div>
            <div className="flex items-center px-6 py-14 sm:px-10 sm:py-20 lg:px-16 xl:px-24">
              <div className="max-w-xl">
                {section.eyebrow && (
                  <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
                    {section.eyebrow}
                  </p>
                )}
                <h2 className="mt-4 font-display text-4xl font-extrabold leading-[0.92] tracking-[-0.03em] text-[#0a0a0a] text-balance sm:text-5xl lg:text-6xl">
                  {section.heading}
                  {section.headingAccent && (
                    <span className="text-gray-400"> {section.headingAccent}</span>
                  )}
                </h2>
                {section.body && (
                  <p className="mt-6 max-w-md text-base leading-relaxed text-gray-600 sm:text-lg">
                    {section.body}
                  </p>
                )}
                {section.items.length > 0 && (
                  <div className="mt-8 space-y-4 border-t border-black/10 pt-8">
                    {section.items.map((item, index) => (
                      <div key={`${item.title}-${index}`} className="flex gap-4">
                        <span className="mt-1.5 h-px w-6 shrink-0 bg-primary" />
                        <div>
                          <p className="text-sm font-bold text-[#0a0a0a]">
                            {itemText(item, "title")}
                          </p>
                          <p className="mt-0.5 text-sm leading-relaxed text-gray-600">
                            {itemText(item, "copy")}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {section.ctaLabel && section.ctaHref && (
                  <SectionLink
                    href={section.ctaHref}
                    className="mt-10 inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#0a0a0a] underline decoration-black/20 underline-offset-8 transition-colors hover:text-primary hover:decoration-primary/40"
                  >
                    {section.ctaLabel} <ArrowRight className="h-4 w-4" />
                  </SectionLink>
                )}
              </div>
            </div>
          </div>
        </section>
      );

    case "product_grid":
      return <ProductGrid section={section} />;

    case "campaign_banner":
      return (
        <section className="relative overflow-hidden bg-[#0a0a0a]">
          <div className="absolute inset-0 bg-[#0a0a0a]">
            {section.imageUrl && (
              <img
                src={section.imageUrl}
                alt={section.imageAlt || ""}
                className="h-full w-full object-cover object-center opacity-70 sm:opacity-55"
                loading="lazy"
                decoding="async"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/30 sm:from-black/80 sm:via-black/45 sm:to-black/20" />
          </div>
          <div className="container relative py-20 sm:py-28 lg:py-32">
            {section.eyebrow && (
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/60">
                {section.eyebrow}
              </p>
            )}
            <h2 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[0.9] tracking-[-0.03em] text-white text-balance sm:text-6xl lg:text-7xl">
              {section.heading}
              {section.headingAccent && (
                <span className="text-white/45"> {section.headingAccent}</span>
              )}
            </h2>
            {section.body && (
              <p className="mt-5 max-w-lg text-base leading-relaxed text-white/75 sm:text-lg">
                {section.body}
              </p>
            )}
            {section.ctaLabel && section.ctaHref && (
              <SectionLink
                href={section.ctaHref}
                className="mt-8 inline-flex h-13 items-center justify-center gap-2 bg-white px-8 py-4 text-[12px] font-bold uppercase tracking-[0.16em] text-[#0a0a0a] transition-all duration-300 hover:bg-primary hover:text-white"
              >
                {section.ctaLabel} <ArrowRight className="h-4 w-4" />
              </SectionLink>
            )}
          </div>
        </section>
      );

    case "trust_support":
      return <TrustSupport section={section} />;

    case "feature_columns":
      return <FeatureColumns section={section} />;

    case "final_cta":
      return (
        <section className="bg-[#0a0a0a] text-white">
          <div className="container grid gap-8 py-16 sm:py-20 lg:grid-cols-[1fr_auto] lg:items-end lg:py-24">
            <div>
              {section.eyebrow && (
                <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/50">
                  {section.eyebrow}
                </p>
              )}
              <h2 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[0.9] tracking-[-0.03em] sm:text-6xl lg:text-7xl">
                {section.heading}
                {section.headingAccent && (
                  <span className="text-white/45"> {section.headingAccent}</span>
                )}
              </h2>
              {section.subheading && (
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">
                  {section.subheading}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:pb-2">
              {section.ctaLabel && section.ctaHref && (
                <SectionLink
                  href={section.ctaHref}
                  className="inline-flex h-13 items-center justify-center gap-2 bg-white px-8 py-4 text-[12px] font-bold uppercase tracking-[0.16em] text-[#0a0a0a] transition-all duration-300 hover:bg-primary hover:text-white"
                >
                  {section.ctaLabel} <ArrowRight className="h-4 w-4" />
                </SectionLink>
              )}
              {section.secondaryCtaLabel && section.secondaryCtaHref && (
                <SectionLink
                  href={section.secondaryCtaHref}
                  className="inline-flex h-13 items-center justify-center gap-2 border border-white/25 px-8 py-4 text-[12px] font-bold uppercase tracking-[0.16em] text-white transition-all duration-300 hover:border-white hover:bg-white/10"
                >
                  {section.secondaryCtaLabel}
                </SectionLink>
              )}
            </div>
          </div>
        </section>
      );

    default:
      return null;
  }
}

export function StorefrontSections({
  pageKey,
  sections: providedSections,
}: {
  pageKey: string;
  sections?: SbStorefrontSection[];
}) {
  const { sections: loadedSections } = useSbStorefrontSections(pageKey);
  const sections = providedSections ?? loadedSections;

  return (
    <>
      {sections.map((section) => (
        <SectionRenderer key={section.id || section.sectionKey} section={section} />
      ))}
    </>
  );
}

export function StorefrontHeader({
  sections,
}: {
  sections: SbStorefrontSection[];
}) {
  const headerSections = sections.filter((section) =>
    isHeaderSection(section.sectionType),
  );

  return (
    <>
      {headerSections.map((section) => (
        <SectionRenderer key={section.id || section.sectionKey} section={section} />
      ))}
    </>
  );
}

export function StorefrontExtras({
  sections,
}: {
  sections: SbStorefrontSection[];
}) {
  const bodySections = sections.filter(
    (section) => !isHeaderSection(section.sectionType),
  );

  return (
    <>
      {bodySections.map((section) => (
        <SectionRenderer key={section.id || section.sectionKey} section={section} />
      ))}
    </>
  );
}
