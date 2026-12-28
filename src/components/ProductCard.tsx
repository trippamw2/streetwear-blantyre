import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Product, formatMWK, getCategoryLabel } from "@/data/products";
import { getProductTypeCode } from "@/data/sbArchitecture";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/hooks/useWishlist";
import { trackSbEvent } from "@/lib/analytics";
import { Check, Heart, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface ProductCardProps {
  product: Product;
  index?: number;
}

const CARD_TYPE_LABELS: Record<string, string> = {
  TEE: "T Shirts",
  VEST: "Vests",
  SHORT_SLEEVE_SHIRT: "Shirts",
  SHORTS: "Shorts",
};

export const ProductCard = ({ product, index = 0 }: ProductCardProps) => {
  const { add } = useCart();
  const { isWishlisted, toggle } = useWishlist(product.id);
  const [selectedType, setSelectedType] = useState(product.types?.[0]?.id || "");
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!product.types?.length) {
      setSelectedType("");
      return;
    }
    if (!product.types.some((type) => type.id === selectedType)) {
      setSelectedType(product.types[0].id);
    }
  }, [product.types, selectedType]);

  const legacySale = Boolean(product.is_on_sale) && (product.discount_percent || 0) > 0;
  const discountPercent = product.discount_percent || 0;
  const displayPrice = Math.round(legacySale ? product.price * (1 - discountPercent / 100) : product.price);
  const compareAtPrice =
    product.compare_at_price && product.compare_at_price > displayPrice
      ? product.compare_at_price
      : legacySale && product.price > displayPrice
        ? Math.round(product.price)
        : null;
  const savingsPct = compareAtPrice
    ? Math.round(((compareAtPrice - displayPrice) / compareAtPrice) * 100)
    : 0;
  const isBestSeller = product.is_best_seller || product.bestseller || false;
  const isNew = product.is_new_arrival || product.new_arrival || false;
  const stockQty = product.stock ?? 0;
  const isInStock = stockQty > 0;
  const typeLabel = CARD_TYPE_LABELS[getProductTypeCode(product)] || getCategoryLabel(product.category) || "Streetwear";

  const gallery = Array.isArray(product.gallery_images)
    ? product.gallery_images.filter((img): img is string => Boolean(img))
    : [];
  const secondaryImage = gallery.find((img) => img && img !== product.image) || null;
  const productHref = `/product/${product.id}`;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const typeName = product.types.find((t) => t.id === selectedType)?.name || product.types[0]?.name || "";
    const fullName = typeName ? `${product.name} (${typeName})` : product.name;
    add({ productKey: `${product.id}-${selectedType}`, productId: product.id, name: fullName, price: displayPrice, image: product.image });
    trackSbEvent("add_to_bag", { product_id: product.id, name: fullName, value: displayPrice, source: "product_card" });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
    window.dispatchEvent(new CustomEvent("sb:cart-open"));
    toast({ title: "Added to bag", description: fullName });
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggle(product.id);
  };

  const visibleTypes = (product.types || []).filter((t) => t?.name).slice(0, 4);
  const hiddenTypes = Math.max(0, (product.types || []).filter((t) => t?.name).length - 4);

  return (
    <div className="sb-rise h-full" style={{ animationDelay: `${Math.min(index * 35, 280)}ms`, animationDuration: "350ms" }}>
      <div className="group flex h-full flex-col border border-black/[0.06] bg-white transition-shadow duration-300 hover:shadow-[0_20px_40px_-24px_rgba(10,10,10,0.25)]">
        <div className="group/media relative aspect-[4/5] overflow-hidden bg-[#f3f3f1]">
          <Link to={productHref} className="block h-full w-full" aria-label={product.name}>
            {product.image ? (
              <>
                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                  decoding="async"
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className={`h-full w-full object-contain object-center transition-all duration-700 ease-out ${
                    secondaryImage ? "group-hover/media:opacity-0" : "group-hover/media:scale-[1.03]"
                  }`}
                />
                {secondaryImage && (
                  <img
                    src={secondaryImage}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="absolute inset-0 h-full w-full object-contain object-center opacity-0 transition-all duration-700 ease-out group-hover/media:scale-[1.02] group-hover/media:opacity-100"
                  />
                )}
              </>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#f3f3f1] px-4 text-center">
                <span className="font-display text-2xl font-extrabold uppercase tracking-[0.2em] text-[#0a0a0a]/25">SB</span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-500">{typeLabel}</span>
              </div>
            )}
          </Link>

          {(savingsPct > 0 || isNew || isBestSeller) && (
            <div className="pointer-events-none absolute left-2.5 top-2.5 flex max-w-[65%] flex-wrap gap-1 sm:left-3 sm:top-3 sm:gap-1.5">
              {savingsPct > 0 && (
                <span className="bg-[#0a0a0a] px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-white">
                  -{savingsPct}%
                </span>
              )}
              {isNew && (
                <span className="border border-black/10 bg-white px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-[#0a0a0a]">
                  New
                </span>
              )}
              {!isNew && isBestSeller && savingsPct === 0 && (
                <span className="border border-black/10 bg-white px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-[#0a0a0a]">
                  Bestseller
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleWishlist}
            aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
            aria-pressed={isWishlisted}
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.06] bg-white/95 text-[#0a0a0a] shadow-sm backdrop-blur-sm transition hover:bg-white sm:right-3 sm:top-3 sm:h-9 sm:w-9"
          >
            <Heart className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isWishlisted ? "fill-[#0a0a0a] text-[#0a0a0a]" : ""}`} />
          </button>

          {!isInStock && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/55">
              <span className="bg-[#141414] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white">Sold out</span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-3 pt-2 sm:p-4 sm:pt-3">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-500">
            SB · {typeLabel}
          </p>
          <h3 className="mt-1 line-clamp-2 text-[13px] font-semibold leading-snug text-[#0a0a0a] sm:text-[14px]">
            <Link to={productHref} className="transition-colors hover:text-gray-600">
              {product.name}
            </Link>
          </h3>

          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-[14px] font-bold tracking-[-0.01em] text-[#0a0a0a] sm:text-[15px]">{formatMWK(displayPrice)}</span>
            {compareAtPrice && (
              <span className="text-[11px] text-gray-400 line-through">{formatMWK(compareAtPrice)}</span>
            )}
          </div>

          {visibleTypes.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1">
              {visibleTypes.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedType(type.id);
                  }}
                  className={`h-7 min-w-[28px] border px-1.5 text-[10px] font-semibold leading-none transition-colors ${
                    selectedType === type.id
                      ? "border-[#0a0a0a] bg-[#0a0a0a] text-white"
                      : "border-black/10 bg-white text-[#141414] hover:border-[#0a0a0a]"
                  }`}
                  aria-label={`Select size ${type.name}`}
                  aria-pressed={selectedType === type.id}
                >
                  {type.name}
                </button>
              ))}
              {hiddenTypes > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1 text-[10px] font-medium text-gray-500">
                  <Plus className="h-3 w-3" />{hiddenTypes}
                </span>
              )}
            </div>
          )}

          <div className="mt-auto pt-3.5">
            <button
              type="button"
              onClick={handleAdd}
              disabled={!isInStock}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 border border-[#0a0a0a] bg-[#0a0a0a] text-[10px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#262626] disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400"
            >
              {justAdded ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Added
                </>
              ) : isInStock ? (
                "Add to bag"
              ) : (
                "Sold out"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
