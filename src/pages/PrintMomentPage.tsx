import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { PrintDesignCard } from "@/components/print-studio/PrintDesignCard";
import { getPrintMoment, PRINT_MOMENTS } from "@/data/sbPrintStudio";
import { usePrintDesigns, usePrintPricing } from "@/hooks/useSbPrintStudio";

const MOMENT_IMAGE: Record<string, string> = {
  birthday: "/images/sb/blue-streetwear-squad.jpg",
  anniversary: "/images/sb/urban-blue-style-duo.jpg",
  wedding: "/images/sb/hero-campaign.jpg",
  baby: "/images/sb/home-menu.jpg",
  graduation: "/images/sb/street-campaign.jpg",
  friends: "/images/sb/home-street.jpg",
  sports: "/images/sb/look-01.jpg",
};

const PrintMomentPage = () => {
  const { momentKey: rawMomentKey } = useParams<{ momentKey: string }>();
  const momentKey = rawMomentKey || "";
  const isAllDesigns = momentKey === "" || momentKey === "all" || momentKey === "designs";
  const moment = getPrintMoment(momentKey);
  const { pricing } = usePrintPricing();
  const { designs, loading } = usePrintDesigns(isAllDesigns ? undefined : momentKey);

  if (!isAllDesigns && (!moment || momentKey === "other")) {
    return <Navigate to={momentKey === "other" ? "/print-studio/custom" : "/print-studio"} replace />;
  }

  const pageTitle = isAllDesigns ? "All Designs" : `${moment!.label} T-Shirts`;
  const pageHeadline = isAllDesigns ? "Find the design that fits your moment." : moment!.headline;
  const pageDescription = isAllDesigns
    ? "Browse every SB Print Studio design across birthdays, weddings, graduations, crews, sports and more. Personalise it and make it yours."
    : `${moment!.headline} Personalised ${moment!.label.toLowerCase()} T-shirts made by SB Print Studio in Malawi.`;
  const pagePath = isAllDesigns ? "/print-studio/designs" : `/print-studio/${moment!.key}`;
  const heroImage = isAllDesigns ? "/images/sb/hero-campaign.jpg" : MOMENT_IMAGE[moment!.key] || "/images/sb/hero-campaign.jpg";
  const heroEyebrow = isAllDesigns ? "SB Print Studio" : moment!.label;

  return (
    <div className="bg-[#fbfbfc] text-[#141414]">
      <SEO
        title={`${pageTitle} | SB Print Studio`}
        description={pageDescription}
        path={pagePath}
        image={heroImage}
      />

      <section className="relative overflow-hidden bg-[#0a0a0a] text-white">
        <div className="absolute inset-0">
          <img
            src={heroImage}
            alt=""
            className="h-full w-full object-cover object-center opacity-40"
            loading="eager"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/30" />
        </div>
        <div className="container relative py-16 sm:py-24">
          <Link to="/print-studio" className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/70 hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Print Studio
          </Link>
          <div className="mt-8 max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/60">{heroEyebrow}</p>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-[0.95] tracking-[-0.03em] sm:text-6xl">
              {pageHeadline}
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
              {isAllDesigns
                ? "Pick a moment, choose a design, and personalise it with the names, dates, or message that make it yours."
                : moment!.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="hero" size="lg">
                <a href="#designs">Choose a Design <ArrowRight /></a>
              </Button>
              <Button asChild variant="outlineGlow" size="lg">
                <Link to="/print-studio/custom">Request Something Custom</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="designs" className="container scroll-mt-24 py-14 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">{isAllDesigns ? "All designs" : `${moment!.label} collection`}</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
              Start with a design. Make it yours.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-gray-600">
            Every design is personalised with your names, dates, roles, numbers, or short message before we produce it.
          </p>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="h-80 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : designs.length === 0 ? (
          <div className="mt-10 border border-black/[0.06] bg-white p-10 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-primary">Custom design</p>
            <p className="mt-4 font-display text-2xl font-bold">This collection is being prepared.</p>
            <p className="mt-2 text-sm text-gray-600">Have something specific in mind? SB can shape a custom design around your moment.</p>
            <Button asChild variant="hero" className="mt-6">
              <Link to="/print-studio/custom">Request Custom Design</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {designs.map((design) => (
              <PrintDesignCard key={design.id} design={design} basePrice={pricing.singleBasePriceMwk} />
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-black/[0.06] bg-[#f6f6f4] py-14 sm:py-20">
        <div className="container">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">More moments</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {isAllDesigns && (
              <span className="border border-primary bg-primary px-4 py-2 text-xs font-semibold text-white">
                All designs
              </span>
            )}
            {PRINT_MOMENTS.filter((item) => item.key !== "other" && (isAllDesigns || item.key !== moment!.key)).map((item) => (
              <Link
                key={item.key}
                to={`/print-studio/${item.key}`}
                className="border border-black/10 bg-white px-4 py-2 text-xs font-semibold text-gray-700 transition-colors hover:border-primary hover:text-primary"
              >
                {item.label}
              </Link>
            ))}
            {!isAllDesigns && (
              <Link
                to="/print-studio/designs"
                className="border border-black/10 bg-white px-4 py-2 text-xs font-semibold text-gray-700 transition-colors hover:border-primary hover:text-primary"
              >
                All designs
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default PrintMomentPage;
