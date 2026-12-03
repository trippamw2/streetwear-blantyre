import { SEO, defaultSEO } from "@/components/SEO";
import {
  StorefrontExtras,
  StorefrontHeader,
} from "@/components/sb/StorefrontSection";
import { useSbStorefrontSections } from "@/hooks/useSbStorefront";

const About = () => {
  const { sections } = useSbStorefrontSections("about");

  return (
    <div className="bg-[#fbfbfc] text-[#141414]">
      <SEO {...defaultSEO.about} path="/about" />
      <StorefrontHeader sections={sections} />
      <StorefrontExtras sections={sections} />
    </div>
  );
};

export default About;
