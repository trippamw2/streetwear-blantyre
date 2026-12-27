import { Link, useNavigate } from "react-router-dom";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useDeliverySettings } from "@/hooks/useDeliverySettings";
import { formatMWK } from "@/data/products";
import { useProducts } from "@/hooks/useProducts";
import { ShoppingBag, Minus, Plus, Trash2, ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export const CartDrawer = ({ children }: { children: React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  const { items, subtotal, deliveryFee, total, count, setQuantity, remove, add } = useCart();
  const { settings } = useDeliverySettings({ enabled: open });
  const { products } = useProducts({ enabled: open });
  const navigate = useNavigate();

  const upsell = useMemo(() => {
    const inCart = new Set(items.map((i) => i.productId).filter(Boolean));
    const cats = new Set(items.map((i) => (products.find((p) => p.id === i.productId)?.category)).filter(Boolean));
    return products
      .filter((p) => p.id && !inCart.has(p.id) && p.inStock !== false && (p.stockQty ?? 1) > 0)
      .sort((a, b) => Number(cats.has(b.category)) - Number(cats.has(a.category)))
      .slice(0, 2);
  }, [items, products]);

  useEffect(() => {
    const openCart = () => setOpen(true);
    window.addEventListener("sb:cart-open", openCart);
    return () => window.removeEventListener("sb:cart-open", openCart);
  }, []);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-0 gap-0 border-l border-black/10">
        {/* Header */}
        <div className="px-5 sm:px-6 py-5 border-b border-black/[0.08] flex items-center justify-between shrink-0">
          <SheetTitle className="sb-section-title flex items-center gap-2 text-[#0a0a0a]">
            Bag <span className="sb-ui-label text-gray-500">({count})</span>
          </SheetTitle>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 px-6 py-10">
            <div className="h-14 w-14 bg-[#f6f6f4] flex items-center justify-center">
              <ShoppingBag className="h-6 w-6 text-gray-400" />
            </div>
            <div>
              <p className="sb-section-title text-[#0a0a0a]">Your bag is empty</p>
              <p className="mt-1 text-[12px] text-gray-500">Add a piece to get started.</p>
            </div>
            <Button asChild variant="hero" size="lg" className="h-10 px-5 text-[10px] font-bold uppercase tracking-[0.14em]" onClick={() => setOpen(false)}>
              <Link to="/shop">Shop all</Link>
            </Button>
          </div>
        ) : (
          <>
            {/* Scrollable content (items + upsell) */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
              <div className="px-4 sm:px-6 py-4 space-y-3">
                {items.map((i) => (
                  <div key={i.productKey} className="flex gap-4 p-3 bg-[#f6f6f4]">
                    <div className="h-24 w-20 sm:h-28 sm:w-24 overflow-hidden shrink-0 bg-[#eee]">
                      <img src={i.image} alt={i.name} className="h-full w-full object-cover object-center bg-gray-100" loading="lazy" decoding="async" />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[12px] font-bold uppercase leading-tight line-clamp-2 text-[#0a0a0a]">{i.name}</p>
                          {i.print && (
                            <p className="mt-1 text-[11px] text-gray-500 leading-snug">
                              {[i.print.tshirtStyle, i.print.tshirtColour, i.print.size, i.print.clothType, i.print.printMethodName, i.print.printArea?.replace(/-/g, " "), i.print.artworkUrl ? "your artwork" : null, i.print.groupPeople && i.print.groupPeople.length > 1 ? `${i.print.groupPeople.length} people` : null].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => remove(i.productKey)}
                          className="p-2 -mt-1 -mr-1 text-gray-400 hover:text-red-600 transition-colors shrink-0"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setQuantity(i.productKey, i.quantity - 1)}
                            className="h-9 w-9 border border-black/10 bg-white hover:bg-black hover:text-white flex items-center justify-center transition-colors"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-9 text-center text-[12px] font-bold">{i.quantity}</span>
                          <button
                            onClick={() => setQuantity(i.productKey, i.quantity + 1)}
                            className="h-9 w-9 border border-black/10 bg-white hover:bg-black hover:text-white flex items-center justify-center transition-colors"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-[12px] font-bold">{formatMWK(i.lineTotalMwk ?? i.price * i.quantity)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {upsell.length > 0 && (
                <div className="border-t border-black/[0.08] px-5 sm:px-6 py-4 bg-[#fbfbfc]">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500 mb-3">Complete the look</p>
                  <div className="grid grid-cols-2 gap-3">
                    {upsell.map((p) => {
                      const defaultType = p.types?.[0];
                      const displayName = defaultType?.name ? `${p.name} (${defaultType.name})` : p.name;
                      return (
                        <div key={p.id} className="group border border-black/[0.06] bg-white text-left flex flex-col">
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              navigate(`/product/${p.id}`);
                            }}
                            className="text-left"
                            aria-label={`View ${p.name}`}
                          >
                            <div className="aspect-[4/5] overflow-hidden bg-[#f3f3f1]">
                              <img src={p.image} alt={p.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                            </div>
                          </button>
                          <div className="p-2.5 flex flex-col gap-2 flex-1">
                            <button
                              type="button"
                              onClick={() => {
                                setOpen(false);
                                navigate(`/product/${p.id}`);
                              }}
                              className="text-left"
                            >
                              <p className="text-[11px] font-semibold leading-snug line-clamp-2">{p.name}</p>
                              <p className="mt-1 text-[11px] text-gray-600">{formatMWK(p.price)}</p>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                add({
                                  productKey: `${p.id}-${defaultType?.id || "default"}`,
                                  productId: p.id,
                                  name: displayName,
                                  price: p.price,
                                  image: p.image,
                                }, 1);
                              }}
                              className="mt-auto min-h-9 w-full border border-black/10 bg-[#f6f6f4] px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#141414] hover:bg-black hover:text-white transition-colors"
                              aria-label={`Add ${p.name} to bag`}
                            >
                              Add to bag
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer - Pinned at bottom */}
            <div className="border-t border-black/[0.08] px-5 sm:px-6 py-5 space-y-4 bg-white shrink-0 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
              {items.length > 0 && subtotal < settings.freeDeliveryThreshold && (
                <div>
                  <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${Math.min(100, (subtotal / settings.freeDeliveryThreshold) * 100)}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-gray-600">Add <span className="font-bold text-[#141414]">{formatMWK(settings.freeDeliveryThreshold - subtotal)}</span>{" "}
                    more for free delivery
                  </p>
                </div>
              )}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-semibold">{formatMWK(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Delivery (estimate)</span>
                  <span className={deliveryFee === 0 ? "text-green-700 font-semibold" : "font-medium"}>
                    {deliveryFee === 0 ? "FREE" : formatMWK(deliveryFee)}
                  </span>
                </div>
                {deliveryFee > 0 && (
                  <p className="text-xs text-gray-500">
                    Free delivery on orders over {formatMWK(settings.freeDeliveryThreshold)}
                  </p>
                )}
                <p className="text-[11px] text-gray-500">Delivery is calculated at checkout. SB may confirm details by WhatsApp or phone.</p>
                <div className="flex items-center justify-between font-bold text-base border-t border-black/[0.08] pt-3">
                  <span className="uppercase tracking-[0.08em] text-[12px]">Total</span>
                  <span>{formatMWK(total)}</span>
                </div>
              </div>

              <Button
                asChild
                variant="hero"
                size="lg"
                className="w-full h-12 text-base"
                onClick={() => setOpen(false)}
              >
                <Link to="/checkout" className="flex items-center justify-center gap-2">
                  Complete Checkout <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <div className="grid grid-cols-3 gap-2 text-[10px] text-gray-600">
                <div className="bg-[#f6f6f4] px-2 py-2 text-center font-medium">Secure PayChangu</div>
                <div className="bg-[#f6f6f4] px-2 py-2 text-center font-medium">14 day exchange</div>
                <div className="bg-[#f6f6f4] px-2 py-2 text-center font-medium">WhatsApp help</div>
              </div>
              <p className="text-[11px] text-center text-gray-500">Airtel Money, TNM Mpamba, Visa & Mastercard · <a href="https://wa.me/265884565963" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">+265 884 565 963</a></p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};
