import { Link } from "react-router-dom";
import { useCompare } from "@/contexts/CompareContext";
import { formatMWK } from "@/data/products";
import { getProductTypeLabel } from "@/data/sbArchitecture";
import { SEO, defaultSEO } from "@/components/SEO";
import { X, ArrowLeft, ShoppingBag, ArrowUpRight, GitCompare } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { toast } from "@/hooks/use-toast";
import type { Product } from "@/data/products";

const priceInfo = (p: Product) => {
  const pct = p.is_on_sale && (p.discount_percent ?? 0) > 0 ? p.discount_percent : 0;
  const salePrice = pct > 0 ? Math.round(p.price * (1 - pct / 100)) : p.price;
  const compareAt =
    p.compare_at_price && p.compare_at_price > salePrice
      ? p.compare_at_price
      : pct > 0
        ? p.price
        : null;
  return { salePrice, compareAt };
};

const Compare = () => {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const { add } = useCart();

  const handleAddToCart = (product: Product) => {
    const { salePrice } = priceInfo(product);
    add({
      productKey: `${product.id}-${product.types?.[0]?.id || "default"}`,
      productId: product.id,
      name: product.name,
      price: salePrice,
      image: product.image,
    });
    toast({ title: "Added to bag", description: product.name });
  };

  if (compareList.length === 0) {
    return (
      <div className="sb-theme min-h-[65vh] bg-[#fbfbfc] text-[#141414]">
        <SEO {...defaultSEO.compare} />
        <div className="container flex min-h-[65vh] flex-col items-center justify-center py-16 text-center">
          <GitCompare className="h-10 w-10 text-[#0a0a0a]" />
          <p className="sb-ui-label mt-5 text-gray-500">Streetwear Blantyre</p>
          <h1 className="mt-3 sb-section-title text-[#0a0a0a]">Compare pieces</h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-gray-600">
            Nothing to compare yet. Add pieces from the shop to compare fit, material, and price side by side.
          </p>
          <Link
            to="/shop"
            className="mt-7 inline-flex h-11 items-center gap-2 bg-[#0a0a0a] px-7 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#262626]"
          >
            Browse shop <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const rows: { label: string; render: (p: Product) => React.ReactNode }[] = [
    {
      label: "Price",
      render: (p) => {
        const { salePrice, compareAt } = priceInfo(p);
        return (
          <div className="flex flex-wrap items-baseline justify-center gap-2">
            <span className="font-bold text-[#0a0a0a]">{formatMWK(salePrice)}</span>
            {compareAt && <span className="text-xs text-gray-400 line-through">{formatMWK(compareAt)}</span>}
          </div>
        );
      },
    },
    {
      label: "Category",
      render: (p) => getProductTypeLabel(p),
    },
    { label: "Fit", render: (p) => p.fit || "See size guide" },
    { label: "Material", render: (p) => p.material || "See details" },
    {
      label: "Availability",
      render: (p) => (
        <span className={p.stock && p.stock > 0 ? "font-semibold text-[#0a0a0a]" : "text-gray-400"}>
          {p.stock && p.stock > 0 ? `${p.stock} in stock` : "Sold out"}
        </span>
      ),
    },
    {
      label: "Details",
      render: (p) => <span className="text-xs leading-relaxed text-gray-600">{p.benefit || "SB everyday streetwear"}</span>,
    },
  ];

  const emptySlots = Math.max(0, 4 - compareList.length);

  return (
    <div className="sb-theme min-h-screen bg-[#fbfbfc] pb-16 text-[#141414]">
      <SEO {...defaultSEO.compare} />

      <div className="border-b border-black/10 bg-white">
        <div className="container py-8 sm:py-10">
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 transition-colors hover:text-[#0a0a0a]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to shop
          </Link>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="sb-ui-label text-gray-500">Side by side</p>
              <h1 className="mt-2 sb-section-title text-[#0a0a0a]">Compare pieces</h1>
            </div>
            <button
              type="button"
              onClick={clearCompare}
              className="h-10 border border-black/15 bg-white px-4 text-[11px] font-bold uppercase tracking-[0.12em] text-[#0a0a0a] transition-colors hover:border-[#0a0a0a]"
            >
              Clear all
            </button>
          </div>
        </div>
      </div>

      <div className="container pt-8">
        {/* Mobile: card layout */}
        <div className="space-y-4 md:hidden">
          {compareList.map((p) => {
            const { salePrice, compareAt } = priceInfo(p);
            const inStock = Boolean(p.stock && p.stock > 0);
            return (
              <div key={p.id} className="relative border border-black/[0.08] bg-white p-4">
                <button
                  type="button"
                  onClick={() => removeFromCompare(p.id)}
                  className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-white text-[#0a0a0a] hover:bg-gray-100"
                  aria-label={`Remove ${p.name} from compare`}
                >
                  <X className="h-4 w-4" />
                </button>

                <Link to={`/product/${p.id}`} className="flex gap-4">
                  <div className="aspect-[4/5] w-24 shrink-0 overflow-hidden bg-[#f3f3f1]">
                    <img src={p.image} alt={p.name} className="h-full w-full object-contain object-center" />
                  </div>
                  <div className="min-w-0 flex-1 pr-8">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-500">
                      {getProductTypeLabel(p)}
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm font-semibold text-[#0a0a0a]">{p.name}</p>
                    <div className="mt-2 flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-bold text-[#0a0a0a]">{formatMWK(salePrice)}</span>
                      {compareAt && (
                        <span className="text-xs text-gray-400 line-through">{formatMWK(compareAt)}</span>
                      )}
                    </div>
                  </div>
                </Link>

                <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-[#f6f6f4] p-2.5">
                    <dt className="text-gray-500">Fit</dt>
                    <dd className="mt-0.5 font-medium text-[#0a0a0a]">{p.fit || "See size guide"}</dd>
                  </div>
                  <div className="bg-[#f6f6f4] p-2.5">
                    <dt className="text-gray-500">Material</dt>
                    <dd className="mt-0.5 font-medium text-[#0a0a0a]">{p.material || "See details"}</dd>
                  </div>
                  <div className="col-span-2 bg-[#f6f6f4] p-2.5">
                    <dt className="text-gray-500">Availability</dt>
                    <dd className={`mt-0.5 font-medium ${inStock ? "text-[#0a0a0a]" : "text-gray-400"}`}>
                      {inStock ? `${p.stock} available` : "Sold out"}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => handleAddToCart(p)}
                  disabled={!inStock}
                  className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 bg-[#0a0a0a] text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#262626] disabled:bg-gray-100 disabled:text-gray-400"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {inStock ? "Add to bag" : "Sold out"}
                </button>
              </div>
            );
          })}
        </div>

        {/* Desktop: table layout */}
        <div className="hidden overflow-x-auto border border-black/[0.08] bg-white md:block">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="w-36 border-b border-black/10 bg-[#f6f6f4] p-4 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-gray-500">
                  Piece
                </th>
                {compareList.map((p) => (
                  <th key={p.id} className="relative border-b border-l border-black/10 bg-[#f6f6f4] p-4 align-top">
                    <button
                      type="button"
                      onClick={() => removeFromCompare(p.id)}
                      className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0a0a0a] shadow-sm hover:bg-gray-100"
                      aria-label={`Remove ${p.name} from compare`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <Link to={`/product/${p.id}`} className="block">
                      <div className="mx-auto aspect-[4/5] w-32 overflow-hidden bg-[#efefef]">
                        <img src={p.image} alt={p.name} className="h-full w-full object-contain object-center" />
                      </div>
                      <p className="mt-3 line-clamp-2 text-sm font-semibold text-[#0a0a0a]">{p.name}</p>
                    </Link>
                  </th>
                ))}
                {Array.from({ length: emptySlots }).map((_, i) => (
                  <th
                    key={`empty-head-${i}`}
                    className="border-b border-l border-dashed border-black/15 bg-white p-4 text-center"
                  >
                    <Link
                      to="/shop"
                      className="text-xs font-semibold text-gray-500 underline-offset-4 hover:text-[#0a0a0a] hover:underline"
                    >
                      + Add piece
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className="border-b border-black/[0.06] last:border-b-0">
                  <td className="bg-[#fafafa] p-4 text-xs font-bold uppercase tracking-[0.1em] text-gray-600">
                    {row.label}
                  </td>
                  {compareList.map((p) => (
                    <td key={p.id} className="border-l border-black/[0.06] p-4 text-center text-sm text-[#141414]">
                      {row.render(p)}
                    </td>
                  ))}
                  {Array.from({ length: emptySlots }).map((_, i) => (
                    <td key={`empty-${row.label}-${i}`} className="border-l border-black/[0.06] p-4" />
                  ))}
                </tr>
              ))}
              <tr className="border-t border-black/10 bg-[#fafafa]">
                <td className="p-4" />
                {compareList.map((p) => {
                  const inStock = Boolean(p.stock && p.stock > 0);
                  return (
                    <td key={p.id} className="border-l border-black/[0.06] p-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(p)}
                        disabled={!inStock}
                        className="inline-flex h-10 w-full items-center justify-center gap-2 bg-[#0a0a0a] text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#262626] disabled:bg-gray-100 disabled:text-gray-400"
                      >
                        <ShoppingBag className="h-4 w-4" />
                        {inStock ? "Add to bag" : "Sold out"}
                      </button>
                    </td>
                  );
                })}
                {Array.from({ length: emptySlots }).map((_, i) => (
                  <td key={`empty-cta-${i}`} className="border-l border-black/[0.06] p-4" />
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Compare;
