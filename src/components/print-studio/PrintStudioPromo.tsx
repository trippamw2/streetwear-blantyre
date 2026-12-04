import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const PrintStudioPromo = () => (
  <section className="border-t border-black/[0.06] bg-[#141414] text-white">
    <div className="grid lg:grid-cols-2">
      <div className="relative min-h-[340px] overflow-hidden sm:min-h-[420px] lg:min-h-[540px]">
        <img
          src="/images/sb/hero-campaign.jpg"
          alt="SB streetwear campaign"
          className="absolute inset-0 h-full w-full object-cover object-center"
          loading="lazy"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute bottom-5 left-5 right-5 flex items-center gap-2 sm:bottom-7 sm:left-7">
          <span className="bg-white/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#141414]">
            SB Print Studio
          </span>
          <span className="bg-black/55 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur">
            Made for your moment
          </span>
        </div>
      </div>

      <div className="flex items-center px-5 py-14 sm:px-10 sm:py-20 lg:px-14">
        <div className="max-w-lg">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-white/55">SB Print Studio</p>
          <h2 className="mt-5 font-display text-4xl font-extrabold leading-[0.94] tracking-[-0.03em] sm:text-5xl text-balance">
            Your moment.<br />Your design.<br /><span className="text-white/55">Your tee.</span>
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/70 sm:text-base">
            Birthdays, weddings, crews, graduations, teams. Turn the moments that matter into a tee you can actually wear.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="hero" size="lg" className="bg-white text-[#141414] hover:bg-white/90">
              <Link to="/print-studio">Create Your Tee <ArrowRight /></Link>
            </Button>
            <Button asChild variant="outlineGlow" size="lg" className="border-white/20 bg-transparent text-white hover:border-white hover:bg-white hover:text-[#141414]">
              <Link to="/print-studio/custom">Request Custom Design</Link>
            </Button>
          </div>
          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">
            Group orders. Rush production. PayChangu checkout.
          </p>
        </div>
      </div>
    </div>
  </section>
);

export default PrintStudioPromo;