import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/deliveryRules";
import {
  calculatePrintLineTotal,
  groupDiscountPct,
  type PrintPricingConfig,
} from "@/data/sbPrintStudio";
import { trackSbEvent } from "@/lib/analytics";

export interface CartPrintMeta {
  designId?: string;
  designSlug?: string;
  momentKey: string;
  designName: string;
  tshirtStyle: string;
  tshirtColour: string;
  size: string;
  clothType?: string;
  garmentTypeKey?: string;
  garmentTypeName?: string;
  garmentSurchargeMwk?: number;
  printMethodKey?: string;
  printMethodName?: string;
  methodSurchargeMwk?: number;
  printArea?: string;
  artworkUrl?: string;
  artworkName?: string;
  artworkFeeMwk?: number;
  artworkWidth?: number;
  artworkHeight?: number;
  artworkDpi?: number;
  artworkScale?: number;
  artworkOffsetX?: number;
  artworkOffsetY?: number;
  artworkRotation?: number;
  textColor?: string;
  textScale?: number;
  fontFamily?: "display" | "serif" | "mono";
  personalisation: Record<string, string>;
  groupPeople?: Array<Record<string, string>>;
  eventDate?: string;
  rush?: boolean;
  isCustom?: boolean;
  basePriceMwk?: number;
  discountPct?: number;
  rushFeeMwk?: number;
  customFeeMwk?: number;
  previewBg?: string;
  previewAccent?: string;
  previewText?: string;
  /** Pricing snapshot so cart quantity changes keep group discounts exact. */
  pricing?: PrintPricingConfig;
}

export interface CartItem {
  productKey: string;
  productId?: string;
  variantId?: string;
  sizeLabel?: string;
  color?: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
  /** Exact line total when an item has per-order fees or group discounts. */
  lineTotalMwk?: number;
  print?: CartPrintMeta;
}

interface CartState {
  items: CartItem[];
  add: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  remove: (productKey: string) => void;
  setQuantity: (productKey: string, qty: number) => void;
  clear: () => void;
  count: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
}

const CartContext = createContext<CartState | undefined>(undefined);
const STORAGE_KEY = "sb-cart";

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const add: CartState["add"] = (item, qty = 1) => {
    trackSbEvent("add_to_bag", {
      product_id: item.productId || item.productKey,
      name: item.name,
      quantity: qty,
      value: item.lineTotalMwk ?? item.price * qty,
      print: Boolean(item.print),
    });
    setItems((prev) => {
      const found = prev.find((p) => p.productKey === item.productKey);
      if (found) {
        return prev.map((p) =>
          p.productKey === item.productKey ? { ...p, quantity: p.quantity + qty } : p
        );
      }
      return [...prev, { ...item, quantity: qty }];
    });
  };

  const remove: CartState["remove"] = (key) => setItems((p) => p.filter((i) => i.productKey !== key));
  const setQuantity: CartState["setQuantity"] = (key, qty) =>
    setItems((p) => {
      if (qty <= 0) return p.filter((i) => i.productKey !== key);
      return p.map((item) => {
        if (item.productKey !== key) return item;
        const pricing = item.print?.pricing;
        if (!pricing) return { ...item, quantity: qty };

        const lineTotal = calculatePrintLineTotal(pricing, qty, {
          rush: item.print?.rush,
          custom: item.print?.isCustom,
          baseOverride: item.print?.basePriceMwk ?? null,
          methodSurchargeMwk: item.print?.methodSurchargeMwk ?? 0,
          garmentSurchargeMwk: item.print?.garmentSurchargeMwk ?? 0,
          artworkSurchargeMwk: item.print?.artworkFeeMwk ?? 0,
        });
        return {
          ...item,
          quantity: qty,
          price: Math.round(lineTotal / qty),
          lineTotalMwk: lineTotal,
          print: item.print
            ? { ...item.print, discountPct: groupDiscountPct(qty, pricing) }
            : item.print,
        };
      });
    });
  const clear = () => setItems([]);

  const count = items.reduce((s, i) => s + i.quantity, 0);
  const subtotal = items.reduce(
    (s, i) => s + (i.lineTotalMwk ?? i.quantity * i.price),
    0,
  );
  // Estimate only. Real fee is selected at checkout by location/speed rules.
  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : subtotal > 0 ? 5000 : 0;
  const total = subtotal + deliveryFee;

  return (
    <CartContext.Provider value={{ items, add, remove, setQuantity, clear, count, subtotal, deliveryFee, total }}>
      {children}
    </CartContext.Provider>
  );
};

const noop = () => {};
const fallback: CartState = {
  items: [],
  add: noop,
  remove: noop,
  setQuantity: noop,
  clear: noop,
  count: 0,
  subtotal: 0,
  deliveryFee: 0,
  total: 0,
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  return ctx ?? fallback;
};

export const FREE_DELIVERY_THRESHOLD_MWK = FREE_DELIVERY_THRESHOLD;
export const DELIVERY_FEE_MWK = 5000;