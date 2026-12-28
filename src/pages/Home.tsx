import { SEO } from "@/components/SEO";
import { StorefrontSections } from "@/components/sb/StorefrontSection";

const Home = () => (
  <div className="sb-theme bg-[#fbfbfc] text-[#141414]">
    <SEO
      title="SB | Your Style. Your Everyday."
      description="SB makes everyday streetwear simple. Shop quality tees, vests, shirts, and shorts in Malawi, made for comfort, lifestyle, and convenience."
      path="/"
    />
    <StorefrontSections pageKey="home" />
  </div>
);

export default Home;
