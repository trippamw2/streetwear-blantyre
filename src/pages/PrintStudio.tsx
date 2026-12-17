import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { PRINT_MOMENTS } from "@/data/sbPrintStudio";
import { usePrintDesigns, usePrintPricing } from "@/hooks/useSbPrintStudio";
import { PrintDesignCard } from "@/components/print-studio/PrintDesignCard";

const MOMENT_IMAGE: Record<string, string> = {
  birthday: "/images/sb/blue-streetwear-squad.jpg",
  anniversary: "/images/sb/urban-blue-style-duo.jpg",
  wedding: "/images/sb/hero-campaign.jpg",
  baby: "/images/sb/home-menu.jpg",
  graduation: "/images/sb/street-campaign.jpg",
  friends: "/images/sb/home-street.jpg",
  sports: "/images/sb/look-01.jpg",
};

const PrintStudio = () => {
  const { pricing } = usePrintPricing();
  const { designs } = usePrintDesigns();
  const featured = designs.slice(0, 4);

  return (
    <div className="bg-[#fbfbfc] text-[#141414]">
      <SEO
        title="SB Print Studio | Make the Moment Wearable"
        description="Create personalised SB T-shirts for birthdays, anniversaries, weddings, graduations, crews, sports and more. Your moment. Your design. Your tee."
        path="/print-studio"
      />

      <section className="relative overflow-hidden bg-[#0a0a0a] text-white">
        <div className="absolute inset-0">
          <img
            src="/images/sb/hero-campaign.jpg"
            alt=""
            className="h-full w-full object-cover object-top opacity-35"
            loading="eager"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/30" />
        </div>
        <div className="container relative py-14 sm:py-12">
          <p className="sb-ui-label text-white/60">SB Print Studio</p>
          <h1 className="mt-3 max-w-3xl sb-editorial-title text-balance">
            Make the moment <span className="text-white/55">wearable.</span>
          </h1>
          <p className="mt-4 max-w-xl text-[12px] leading-relaxed text-white/75 sm:text-[13px]">
            Your story deserves more than a plain tee. Personalise an SB design for the moments people remember.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild variant="hero" size="lg" className="h-10 px-5 text-[10px] font-bold uppercase tracking-[0.14em]">
              <a href="#moments">Create Your Tee <ArrowRight /></a>
            </Button>
            <Button asChild variant="outlineGlow" size="lg" className="h-10 px-5 text-[10px] font-bold uppercase tracking-[0.14em]">
              <Link to="/print-studio/designs">Explore Designs</Link>
            </Button>
            <Button asChild variant="outlineGlow" size="lg" className="h-10 px-5 text-[10px] font-bold uppercase tracking-[0.14em]">
              <Link to="/print-studio/my-designs">My Designs</Link>
            </Button>
          </div>
        </div>
      </section>

      <section id="moments" className="container scroll-mt-20 py-10 sm:py-14">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end">
          <div>
            <p className="sb-ui-label text-primary">Choose the moment</p>
            <h2 className="mt-2 sb-section-title text-balance">
              Every occasion has its own energy.
            </h2>
          </div>
          <p className="max-w-xl text-[12px] leading-relaxed text-gray-600 sm:text-[13px] lg:justify-self-end">
            Start with the moment you are celebrating. Pick a design, make it personal, and we will handle the craft.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {PRINT_MOMENTS.map((moment, index) => {
            const image = MOMENT_IMAGE[moment.key];
            const isCustom = moment.key === "other";
            return (
              <Link
                key={moment.key}
                to={isCustom ? "/print-studio/custom" : `/print-studio/${moment.key}`}
                className={`group relative flex min-h-[240px] flex-col justify-end overflow-hidden p-5 transition-opacity duration-200 hover:opacity-95 sm:min-h-[300px] ${
                  isCustom ? "bg-[#141414] text-white" : "bg-[#0f0f10] text-white"
                }`}
              >
                {image ? (
                  <>
                    <img
                      src={image}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover object-center opacity-55 transition-transform duration-700 group-hover:scale-[1.03]"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />
                  </>
                ) : (
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.16),transparent_45%),linear-gradient(180deg,#1b1b1b_0%,#0a0a0a_100%)]" />
                )}

                <div className="absolute left-6 top-6 flex items-center gap-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-white/65">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="h-px w-8 bg-white/30" />
                </div>

                <div className="relative">
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/60">SB Print Studio</p>
                  <h3 className="mt-2 text-[18px] font-bold uppercase leading-tight">{moment.label}</h3>
                  <p className="mt-2 max-w-[28ch] text-[12px] leading-relaxed text-white/75">{moment.description}</p>
                  <span className="mt-4 inline-flex items-center gap-2 sb-ui-label text-white transition-colors group-hover:text-white/80">
                    {isCustom ? "Start a custom request" : "Explore designs"} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="border-y border-black/10 bg-[#f6f6f4] py-10 sm:py-14">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="sb-ui-label text-primary">How it works</p>
              <h2 className="mt-2 sb-section-title text-balance">A simple plan for a meaningful tee.</h2>
              <p className="mt-3 max-w-lg text-[12px] leading-relaxed text-gray-600 sm:text-[13px]">
                You bring the moment. We give you a clear path from idea to finished piece.
              </p>
              <div className="mt-8 space-y-5">
                {[
                  ["01", "Pick the occasion", "Choose the moment you are celebrating, from birthdays to crews and everything in between."],
                  ["02", "Choose a design", "Start with a curated SB design that already has the right mood."],
                  ["03", "Make it personal", "Add names, dates, numbers, roles, or a short message that means something."],
                  ["04", "We print it right", "SB confirms the details, produces your tee, and gets it ready for collection or delivery."],
                ].map(([n, t, d]) => (
                  <div key={n} className="flex gap-4 border-b border-black/[0.06] pb-5 last:border-b-0 last:pb-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#0a0a0a] text-[11px] font-bold text-white">{n}</span>
                    <div>
                      <p className="text-[13px] font-bold uppercase tracking-[0.04em] text-[#0a0a0a]">{t}</p>
                      <p className="mt-1 text-[12px] leading-relaxed text-gray-600">{d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="overflow-hidden border border-black/[0.06] bg-white">
              <img src="/images/sb/blue-streetwear-squad.jpg" alt="People wearing SB streetwear" className="h-full w-full object-cover object-top" loading="lazy" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-black/[0.06] bg-white">
        <div className="container py-4">
          <details className="group">
            <summary className="cursor-pointer list-none flex items-center justify-between text-sm font-medium text-gray-800">
              <span>Help & policies</span>
              <span className="text-xs text-gray-500 group-open:hidden">View</span>
            </summary>
            <div className="mt-3 grid gap-3 text-xs text-gray-600 sm:grid-cols-3">
              <p><span className="font-semibold text-gray-900">Support:</span> <a href="https://wa.me/265884565963" className="font-semibold text-primary hover:underline" target="_blank" rel="noopener noreferrer">WhatsApp +265 884 565 963</a></p>
              <p><span className="font-semibold text-gray-900">Before print:</span> we confirm details before production.</p>
              <p><span className="font-semibold text-gray-900">After delivery:</span> 14-day eligible exchange / 30-day quality cover for faults.</p>
            </div>
          </details>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="container py-10 sm:py-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="sb-ui-label text-primary">Featured designs</p>
              <h2 className="mt-2 sb-section-title">Start with something worth wearing.</h2>
            </div>
            <Link to="/print-studio/designs" className="sb-ui-label text-[#0a0a0a] transition-colors hover:text-primary">
              Browse all designs
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:gap-x-3 lg:grid-cols-4">
            {featured.map((d) => (
              <PrintDesignCard key={d.id} design={d} basePrice={pricing.singleBasePriceMwk} />
            ))}
          </div>
        </section>
      )}

      <section className="bg-[#0a0a0a] py-10 text-white sm:py-14">
        <div className="container grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-2xl">
            <p className="sb-ui-label text-white/55">Custom request</p>
            <h2 className="mt-2 sb-editorial-title text-balance">Have a different idea in mind?</h2>
            <p className="mt-3 max-w-lg text-[12px] leading-relaxed text-white/70 sm:text-[13px]">
              Tell us the occasion, the wording, and the feeling you want the tee to carry. SB will review your request before production.
            </p>
          </div>
          <Button asChild variant="hero" size="lg" className="h-10 w-full px-5 text-[10px] font-bold uppercase tracking-[0.14em] sm:w-auto">
            <Link to="/print-studio/custom">Request Custom Design <ArrowRight /></Link>
          </Button>
        </div>
      </section>
    </div>
  );
};

export default PrintStudio;