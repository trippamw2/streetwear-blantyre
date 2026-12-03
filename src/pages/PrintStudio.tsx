import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { PRINT_MOMENTS } from "@/data/sbPrintStudio";
import { usePrintDesigns, usePrintPricing } from "@/hooks/useSbPrintStudio";
import { PrintDesignCard } from "@/components/print-studio/PrintDesignCard";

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
        <div className="container relative py-20 sm:py-28 lg:py-36">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/60">SB Print Studio</p>
          <h1 className="mt-5 max-w-4xl font-display text-4xl font-extrabold leading-[0.92] tracking-[-0.03em] sm:text-6xl lg:text-7xl text-balance">
            Make the moment <span className="text-white/55">wearable.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
            Create personalised T-shirts for the moments that matter. Your moment. Your design. Your tee.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild variant="hero" size="lg">
              <Link to="/print-studio#moments">Create Your Tee <ArrowRight /></Link>
            </Button>
            <Button asChild variant="outlineGlow" size="lg">
              <Link to="/print-studio/birthday">Explore Designs</Link>
            </Button>
          </div>
        </div>
      </section>

      <section id="moments" className="container scroll-mt-24 py-16 sm:py-24">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">Choose your moment</p>
          <h2 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">What are you celebrating?</h2>
          <p className="mt-4 text-sm leading-relaxed text-gray-600 sm:text-base">
            Pick the moment. We’ll help you turn it into a personalised SB tee.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRINT_MOMENTS.map((moment) => (
            <Link
              key={moment.key}
              to={moment.key === "other" ? "/print-studio/custom" : `/print-studio/${moment.key}`}
              className="group relative overflow-hidden border border-black/[0.06] bg-white p-6 transition-all duration-500 hover:border-black/15 hover:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.18)]"
            >
              <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${moment.cardTone}`} />
              <div className="text-3xl" aria-hidden="true">{moment.emoji}</div>
              <h3 className="mt-4 font-display text-xl font-extrabold tracking-tight">{moment.label}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{moment.description}</p>
              <span className="mt-6 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#141414] group-hover:text-primary transition-colors">
                {moment.key === "other" ? "Request Custom Design" : "Choose a Moment"} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-black/[0.06] bg-[#f6f6f4] py-16 sm:py-24">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">How it works</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">From moment to tee, in a few steps.</h2>
              <div className="mt-8 space-y-5">
                {[
                  ["01", "Choose your moment", "Birthday, wedding, graduation, crew, sports — or something completely yours."],
                  ["02", "Pick a design", "Start from a curated SB design. No blank canvas unless you want one."],
                  ["03", "Personalise it", "Add names, dates, numbers, roles, or a short message."],
                  ["04", "Pay & we produce", "We confirm, print, quality-check, and get it ready for collection or delivery."],
                ].map(([n, t, d]) => (
                  <div key={n} className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#141414] text-[11px] font-bold text-white">{n}</span>
                    <div>
                      <p className="font-display font-bold text-lg">{t}</p>
                      <p className="text-sm text-gray-600">{d}</p>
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

      {featured.length > 0 && (
        <section className="container py-16 sm:py-24">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">Featured designs</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Start with a design that fits.</h2>
            </div>
            <Link to="/print-studio/birthday" className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#141414] hover:text-primary">
              Browse all designs →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {featured.map((d) => (
              <PrintDesignCard key={d.id} design={d} basePrice={pricing.singleBasePriceMwk} />
            ))}
          </div>
        </section>
      )}

      <section className="bg-[#141414] py-16 text-white sm:py-24">
        <div className="container text-center">
          <Sparkles className="mx-auto h-8 w-8 text-white/60" />
          <h2 className="mt-5 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Don't see your design?</h2>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
            Create something completely yours. Tell us the occasion, the wording, and the vibe — SB will review it before production.
          </p>
          <Button asChild variant="hero" size="lg" className="mt-8">
            <Link to="/print-studio/custom">Request Custom Design <ArrowRight /></Link>
          </Button>
        </div>
      </section>
    </div>
  );
};

export default PrintStudio;
