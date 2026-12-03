import { SEO } from "@/components/SEO";
import { StorefrontSections } from "@/components/sb/StorefrontSection";
import { PrintStudioPromo } from "@/components/print-studio/PrintStudioPromo";

const Home = () => (
  <div className="bg-[#fbfbfc] text-[#141414]">
    <SEO
      title="SB | Your Style. Your Everyday."
      description="SB makes everyday streetwear simple. Shop quality tees, vests, shirts, and shorts in Malawi, made for comfort, lifestyle, and convenience."
      path="/"
    />
    <StorefrontSections pageKey="home" />
    <PrintStudioPromo />
  </div>
);

export default Home;
