import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Product, formatMWK, getBrandName, getCategoryLabel } from "@/data/products";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/hooks/useWishlist";
import { trackSbEvent } from "@/lib/analytics";
import { Heart, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface ProductCardProps {
  product: Product;
  index?: number;
}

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

  const isOnSale = product.is_on_sale || false;
  const discountPercent = product.discount_percent || 0;
  const isBestSeller = product.is_best_seller || product.bestseller || false;
  const isNew = product.is_new_arrival || product.new_arrival || false;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const typeName = product.types.find((t) => t.id === selectedType)?.name || product.types[0]?.name || "";
    const fullName = typeName ? `${product.name} (${typeName})` : product.name;
    const finalPrice = isOnSale && discountPercent > 0 ? product.price * (1 - discountPercent / 100) : product.price;
    add({ productKey: `${product.id}-${selectedType}`, productId: product.id, name: fullName, price: finalPrice, image: product.image });
    trackSbEvent("add_to_bag", { product_id: product.id, name: fullName, value: finalPrice, source: "product_card" });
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

  const visibleTypes = (product.types || []).slice(0, 4);
  const hiddenTypes = (product.types || []).length > 4 ? (product.types || []).length - 4 : 0;
  const displayPrice = isOnSale && discountPercent > 0 ? product.price * (1 - discountPercent / 100) : product.price;
  const stockQty = product.stock ?? 0;
  const isInStock = stockQty > 0;

  const badges: { key: string; label: string; className: string }[] = [];
  if (isOnSale && discountPercent > 0) badges.push({ key: "sale", label: `-${discountPercent}%`, className: "bg-[#0a0a0a] text-white" });
  if (isNew) badges.push({ key: "new", label: "New", className: "bg-white text-[#0a0a0a]" });
  if (isBestSeller) badges.push({ key: "best", label: "Bestseller", className: "bg-white text-[#0a0a0a]" });

  return (
    <div className="sb-rise h-full" style={{ animationDelay: `${Math.min(index * 35, 280)}ms`, animationDuration: "350ms" }}>
      <Link to={`/product/${product.id}`} className="group flex h-full flex-col bg-white">
        <div className="relative aspect-[4/5] overflow-hidden bg-[#efefed]">
          {product.image ? (
            <>
              {(() => {
                const images = (product as unknown as { images?: string[] }).images || [];
                const secondary = images.find((img) => img && img !== product.image);
                return (
                  <>
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      className={`h-full w-full object-cover object-top transition-transform duration-700 ease-out ${secondary ? "group-hover:opacity-0" : "group-hover:scale-[1.03]"}`}
                    />
                    {secondary && (
                      <img
                        src={secondary}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover object-top opacity-0 transition-all duration-700 ease-out group-hover:scale-[1.02] group-hover:opacity-100"
                      />
                    )}
                  </>
                );
              })()}
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#f3f3f1] px-4 text-center">
              <span className="font-display text-xl font-extrabold uppercase tracking-[0.2em] text-primary/25">SB</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-500">{getCategoryLabel(product.category)}</span>
            </div>
          )}

          {badges.length > 0 && (
            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
              {badges.map((badge) => (
                <span key={badge.key} className={`px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] ${badge.className}`}>
                  {badge.label}
                </span>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleWishlist}
            aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow-sm backdrop-blur-sm transition hover:bg-white"
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
          </button>

          {!isInStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/45">
              <span className="bg-[#141414] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white">Sold out</span>
            </div>
          )}

          {isInStock && stockQty <= 5 && (
            <span className="absolute bottom-3 left-3 bg-white/95 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-[#141414]">
              Only {stockQty} left
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col px-0.5 pt-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-500">
                {getBrandName(product.brand)}
              </p>
              <h3 className="mt-1 line-clamp-2 text-[13px] font-semibold leading-snug text-[#111] sm:text-[14px]">
                {product.name}
              </h3>
            </div>
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[14px] font-bold text-[#0a0a0a]">{formatMWK(displayPrice)}</span>
            {isOnSale && discountPercent > 0 && (
              <span className="text-[11px] text-gray-400 line-through">{formatMWK(product.price)}</span>
            )}
          </div>

          {visibleTypes.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {visibleTypes.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedType(type.id);
                  }}
                  className={`min-w-[34px] border px-2 py-1 text-[10px] font-semibold transition-colors ${
                    selectedType === type.id
                      ? "border-[#111] bg-[#111] text-white"
                      : "border-gray-200 bg-white text-gray-700 hover:border-gray-400"
                  }`}
                  aria-label={`Select size ${type.name}`}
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

          <div className="mt-auto pt-4">
            <Button
              onClick={handleAdd}
              variant="outline"
              size="sm"
              className="h-10 w-full rounded-none border-[#111] bg-white text-[10px] font-bold uppercase tracking-[0.14em] text-[#111] hover:bg-[#111] hover:text-white"
              disabled={!isInStock}
            >
              {justAdded ? "Added" : isInStock ? "Add to bag" : "Sold out"}
            </Button>
          </div>
        </div>
      </Link>
    </div>
  );
};
