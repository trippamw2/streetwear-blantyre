import { CreditCard, MessageCircle, RefreshCw, Truck } from "lucide-react";

const items = [
  { icon: Truck, title: "Malawi delivery", description: "Blantyre 1 to 3 days. Other areas 3 to 5 working days. Free over MWK 50,000." },
  { icon: CreditCard, title: "PayChangu checkout", description: "Airtel Money, TNM Mpamba, Visa, Mastercard." },
  { icon: RefreshCw, title: "Easy exchange", description: "14 day size exchange. 30 day quality cover for faults." },
  { icon: MessageCircle, title: "Real WhatsApp help", description: "Streetwear Blantyre by Onlinegy: +265 884 565 963." },
];

interface StorefrontTrustStripProps {
  compact?: boolean;
  className?: string;
}

export const StorefrontTrustStrip = ({ compact = false }: StorefrontTrustStripProps) => (
  <section className="border-y border-black/10 bg-[#f6f6f4]">
    <div className={`container grid gap-3 ${compact ? "grid-cols-2 py-4 sm:grid-cols-4" : "grid-cols-2 py-5 sm:gap-4 lg:grid-cols-4 sm:py-6"}`}>
      {items.map(({ icon: Icon, title, description }) => (
        <div key={title} className={`flex ${compact ? "items-center gap-2" : "items-start gap-3"}`}>
          <div className={`flex shrink-0 items-center justify-center bg-white border border-black/10 text-primary ${compact ? "h-8 w-8" : "mt-0.5 h-9 w-9"}`}>
            <Icon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
          </div>
          <div className="min-w-0">
            <p className={`font-bold uppercase tracking-[0.08em] text-gray-900 ${compact ? "text-[10px] leading-tight" : "text-[11px]"}`}>{title}</p>
            <p className={`text-gray-600 ${compact ? "mt-0.5 text-[10px] leading-snug" : "mt-1 text-[11px] leading-relaxed"}`}>{description}</p>
          </div>
        </div>
      ))}
    </div>
  </section>
);
