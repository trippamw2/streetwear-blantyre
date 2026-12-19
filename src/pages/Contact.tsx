import { SEO, defaultSEO } from "@/components/SEO";
import { StorefrontExtras, StorefrontHeader } from "@/components/sb/StorefrontSection";
import { useSbStorefrontSections } from "@/hooks/useSbStorefront";
import { buildWhatsAppLink, defaultMessage } from "@/lib/whatsapp";
import { MapPin, MessageCircle, Truck } from "lucide-react";

const WHATSAPP_NUMBER = "+265 884 565 963";
const WHATSAPP_LINK = "https://wa.me/265884565963";

const Contact = () => {
  const { sections } = useSbStorefrontSections("contact");

  return (
    <div className="min-h-screen bg-white text-[#141414]">
      <SEO {...defaultSEO.contact} path="/contact" />

      <StorefrontHeader sections={sections} />
      <div className="container pt-6">
        <p className="text-[11px] uppercase tracking-[0.14em] text-gray-500">Streetwear Blantyre by Onlinegy</p>
      </div>

      <div className="container py-10 sm:py-14">
        <div className="grid gap-px bg-black/10 lg:grid-cols-3">
          <div className="flex flex-col justify-between bg-primary p-6 text-white sm:p-8">
            <div>
              <MessageCircle className="h-5 w-5 text-white/80" />
              <h2 className="mt-4 sb-section-title text-white">WhatsApp</h2>
              <p className="mt-2 text-[12px] leading-relaxed text-white/85">Fastest way to get help.</p>
              <p className="mt-2 text-[12px] font-semibold text-white">{WHATSAPP_NUMBER}</p>
            </div>
            <a href={buildWhatsAppLink(defaultMessage)} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex h-10 items-center justify-center bg-white px-5 text-[10px] font-bold uppercase tracking-[0.14em] text-primary transition-colors hover:bg-blue-50">
              Chat now
            </a>
          </div>

          <div className="bg-white p-6 sm:p-8">
            <MapPin className="h-5 w-5 text-primary" />
            <h2 className="mt-4 text-[16px] font-black uppercase tracking-[-0.01em] text-[#141414]">Pickup</h2>
            <p className="mt-2 text-[12px] leading-relaxed text-gray-600">Pickup in Blantyre. We message you when ready.</p>
            <p className="mt-2 text-[12px] text-gray-600">Ask on WhatsApp for pickup details.</p>
          </div>

          <div className="bg-white p-6 sm:p-8">
            <Truck className="h-5 w-5 text-primary" />
            <h2 className="mt-4 text-[16px] font-black uppercase tracking-[-0.01em] text-[#141414]">Delivery</h2>
            <p className="mt-2 text-[12px] leading-relaxed text-gray-600">Blantyre: 1-3 days.</p>
            <p className="mt-1 text-[12px] text-gray-600">Other areas: 3-5 working days.</p>
          </div>
        </div>

        <div className="mt-px grid gap-px bg-black/10 sm:grid-cols-2">
          <div className="bg-[#f6f6f4] p-6 sm:p-8">
            <h2 className="text-[14px] font-bold uppercase tracking-[0.04em] text-[#141414]">Safe payment</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {["Airtel Money", "TNM Mpamba", "Visa", "Mastercard", "PayChangu"].map((m) => <span key={m} className="border border-black/10 bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.04em] text-gray-700">{m}</span>)}
            </div>
            <p className="mt-3 text-[12px] text-gray-600">If payment fails, retry from your order page.</p>
          </div>
          <div className="bg-[#f6f6f4] p-6 sm:p-8">
            <h2 className="text-[14px] font-bold uppercase tracking-[0.04em] text-[#141414]">Buy with confidence</h2>
            <ul className="mt-3 space-y-2 text-[12px] text-gray-600">
              <li><a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">{WHATSAPP_NUMBER}</a> on WhatsApp</li>
              <li>14 day size exchange on eligible items.</li>
              <li>30 day quality cover for faults.</li>
              <li>Order confirmation and tracking.</li>
            </ul>
          </div>
        </div>
      </div>
      <StorefrontExtras sections={sections} />
    </div>
  );
};

export default Contact;
