import { Link } from "react-router-dom";
import { formatMWK } from "@/data/products";
import type { PrintDesign } from "@/hooks/useSbPrintStudio";
import { PrintDesignPreview } from "./PrintDesignPreview";

interface Props {
  design: PrintDesign;
  basePrice: number;
}

export const PrintDesignCard = ({ design, basePrice }: Props) => {
  const price = design.basePriceMwk ?? basePrice;
  return (
    <Link
      to={`/print-studio/design/${design.slug}`}
      className="group flex h-full flex-col overflow-hidden border border-black/[0.06] bg-white transition-all duration-500 hover:border-black/15 hover:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.18)]"
    >
      <div className="overflow-hidden border-b border-black/[0.05] bg-[#eceae5]">
        <PrintDesignPreview
          name={design.name}
          previewBg={design.previewBg}
          previewAccent={design.previewAccent}
          previewText={design.previewText}
          artworkUrl={design.artworkUrl}
          className="transition-transform duration-700 group-hover:scale-[1.02]"
        />
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-primary">{design.momentKey}</p>
        <h3 className="mt-2 font-display text-lg font-extrabold tracking-tight text-[#141414]">{design.name}</h3>
        <p className="mt-2 text-sm text-gray-600 line-clamp-2">{design.description || "Personalised SB Print Studio design."}</p>
        <div className="mt-auto flex items-center justify-between pt-5">
          <span className="text-sm font-bold text-[#141414]">{formatMWK(price)}</span>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-gray-500 group-hover:text-primary transition-colors">
            Personalise →
          </span>
        </div>
      </div>
    </Link>
  );
};
