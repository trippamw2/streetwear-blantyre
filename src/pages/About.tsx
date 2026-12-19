import { SEO, defaultSEO } from "@/components/SEO";
import {
  StorefrontExtras,
  StorefrontHeader,
} from "@/components/sb/StorefrontSection";
import { useSbStorefrontSections } from "@/hooks/useSbStorefront";

const About = () => {
  const { sections } = useSbStorefrontSections("about");

  return (
    <div className="bg-white text-[#141414]">
      <SEO {...defaultSEO.about} path="/about" />
      <StorefrontHeader sections={sections} />
      <StorefrontExtras sections={sections} />
      <div className="border-t border-black/10">
        <div className="container py-6">
          <p className="text-[11px] uppercase tracking-[0.14em] text-gray-500">
            Streetwear Blantyre by Onlinegy
          </p>
        </div>
      </div>
    </div>
  );
};

export default About;
