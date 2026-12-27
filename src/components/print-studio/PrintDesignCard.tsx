import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { formatMWK } from "@/data/products";
import { getPrintMoment } from "@/data/sbPrintStudio";
import type { PrintDesign } from "@/hooks/useSbPrintStudio";
import { PrintDesignPreview } from "./PrintDesignPreview";

interface Props {
  design: PrintDesign;
  basePrice: number;
}

export const PrintDesignCard = ({ design, basePrice }: Props) => {
  const price = design.basePriceMwk ?? basePrice;
  const momentLabel = getPrintMoment(design.momentKey)?.label ?? "SB Print Studio";
  return (
    <Link
      to={`/print-studio/design/${design.slug}`}
      className="group flex h-full flex-col overflow-hidden bg-white transition-opacity duration-300 hover:opacity-95"
    >
      <div className="overflow-hidden bg-[#eceae5]">
        <PrintDesignPreview
          name={design.name}
          previewBg={design.previewBg}
          previewAccent={design.previewAccent}
          previewText={design.previewText}
          artworkUrl={design.artworkUrl}
          className="transition-transform duration-700 group-hover:scale-[1.02]"
        />
      </div>
      <div className="flex flex-1 flex-col pt-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#141414]/55">{momentLabel}</p>
        <h3 className="mt-1.5 font-display text-[15px] font-extrabold uppercase tracking-[0.01em] text-[#141414]">{design.name}</h3>
        <p className="mt-1.5 text-[12px] leading-relaxed text-gray-600 line-clamp-2">{design.description || "Personalised SB Print Studio design."}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="text-[13px] font-bold text-[#141414]">{formatMWK(price)}</span>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#141414]/70 transition-colors group-hover:text-[#141414]">
            Personalise <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};
