import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { formatMWK } from "@/data/products";
import { Button } from "@/components/ui/button";
import { SEO } from "@/components/SEO";
import { PageSkeleton } from "@/components/Skeletons";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { redirectToPayChangu } from "@/lib/paychangu";
import { buildSbPaymentRef } from "@/lib/paymentRefs";
import { isOrderPayable } from "@/lib/paymentStatus";
import { verifyOrderPayment } from "@/lib/paymentVerify";
import { ArrowLeft, Check, Truck, Package, MessageCircle, Sparkles, CreditCard } from "lucide-react";
import { format } from "date-fns";

interface OrderDetail {
  id: string;
  status: string;
  payment_status?: string | null;
  total_mwk: number;
  customer_name: string;
  customer_phone: string;
  customer_location: string | null;
  notes: string | null;
  created_at: string;
}

interface ItemRow {
  id: string;
  product_name: string;
  unit_price_mwk: number;
  quantity: number;
}

const steps = [
  { key: "new", label: "Order placed", icon: Check },
  { key: "confirmed", label: "Confirmed", icon: Sparkles },
  { key: "dispatched", label: "On the way", icon: Truck },
  { key: "delivered", label: "Delivered", icon: Package },
];

const stepIndex = (status: string) => steps.findIndex((s) => s.key === status);

const OrderDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [items, setItems] = useState<ItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentNotice, setPaymentNotice] = useState<{ tone: "success" | "pending" | "error"; text: string } | null>(null);
  const paymentParam = searchParams.get("payment");
  const verifiedRef = useRef(false);

  useEffect(() => {
    if (!id || !user) return;
    Promise.all([
      supabase.from("orders").select("*").eq("id", id).maybeSingle(),
      supabase.from("order_items").select("id, product_name, unit_price_mwk, quantity").eq("order_id", id),
    ]).then(([o, i]) => {
      setOrder(o.data as any);
      setItems(i.data ?? []);
      setLoading(false);
    });
  }, [id, user]);

  // PayChangu redirects the browser back here after checkout. Ask the server to
  // re-query the provider (the webhook may still be in flight).
  useEffect(() => {
    if (!paymentParam || !id || !user || verifiedRef.current) return;
    verifiedRef.current = true;
    let cancelled = false;

    verifyOrderPayment(id).then((result) => {
      if (cancelled || !result) return;

      if (result.status === "paid") {
        setPaymentNotice({ tone: "success", text: "Payment received. Your order is confirmed." });
        supabase
          .from("orders")
          .select("*")
          .eq("id", id)
          .maybeSingle()
          .then(({ data }) => {
            if (data) setOrder(data as any);
          });
      } else if (result.status === "pending") {
        setPaymentNotice({
          tone: "pending",
          text: "We're waiting for PayChangu to confirm this payment. This page updates once it clears.",
        });
      } else if (result.status === "failed") {
        setPaymentNotice({
          tone: "error",
          text: "That payment did not complete. You can try again below.",
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [paymentParam, id, user]);

  if (authLoading || loading) return <PageSkeleton />;
  if (!user) {
    window.location.href = `/auth?redirect=/orders/${id}`;
    return null;
  }
  if (!order) return <div className="container py-20 text-center text-muted-foreground">Order not found.</div>;

  const idx = order.status === "cancelled" ? -1 : stepIndex(order.status);

  return (
    <div className="container py-12 max-w-3xl">
      <SEO title={"Order " + (order?.id?.slice(0,8).toUpperCase() || "")} description="Track your SB order" />
      <Link to="/orders" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="h-4 w-4" /> All orders
      </Link>

      <div className="rounded-3xl bg-card border border-border/60 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Order ref</p>
            <h1 className="font-display font-bold text-2xl">#{order.id.slice(0, 8).toUpperCase()}</h1>
            <p className="text-xs text-muted-foreground mt-1">{format(new Date(order.created_at), "PPPp")}</p>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-gradient-brand text-gray-900 text-xs font-bold uppercase">{order.status}</span>
        </div>

        {paymentNotice && (
          <div
            className={`rounded-2xl border px-4 py-3 text-sm ${
              paymentNotice.tone === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : paymentNotice.tone === "error"
                  ? "bg-red-50 border-red-200 text-red-800"
                  : "bg-amber-50 border-amber-200 text-amber-800"
            }`}
          >
            {paymentNotice.text}
          </div>
        )}

        {paymentNotice?.tone === "success" && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Check className="h-5 w-5" />
              </span>
              <p className="font-display font-bold text-lg text-emerald-900">
                Payment received. Order confirmed.
              </p>
            </div>
            <p className="text-sm text-emerald-800">
              Order <span className="font-bold">#{order.id.slice(0, 8).toUpperCase()}</span> is confirmed and being packed.
              We will keep you posted as it moves through dispatch.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to="/orders">Track my orders</Link>
              </Button>
              <Button asChild variant="whatsapp" size="sm">
                <a href={buildWhatsAppLink(`Hi SB, I just paid for order #${order.id.slice(0, 8).toUpperCase()}. Here is my confirmation.`)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" /> WhatsApp confirmation
                </a>
              </Button>
            </div>
          </div>
        )}

        {/* Tracker */}
        {order.status !== "cancelled" && (
          <div>
            <div className="grid grid-cols-4 gap-2">
              {steps.map((s, i) => {
                const reached = i <= idx;
                return (
                  <div key={s.key} className="flex flex-col items-center text-center gap-2">
                    <div className={`h-10 w-10 rounded-full flex items-center justify-center border-2 ${reached ? "bg-gradient-brand border-transparent text-gray-900" : "border-border text-muted-foreground"}`}>
                      <s.icon className="h-4 w-4" />
                    </div>
                    <p className={`text-xs ${reached ? "font-semibold" : "text-muted-foreground"}`}>{s.label}</p>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 h-1 bg-border rounded-full overflow-hidden">
              <div className="h-full bg-gradient-brand transition-all" style={{ width: `${((idx + 1) / steps.length) * 100}%` }} />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="space-y-3">
          <h2 className="font-display font-semibold">Items</h2>
          {items.map((i) => (
            <div key={i.id} className="flex items-center justify-between gap-3 py-2 border-b border-border/60 last:border-0">
              <p className="text-sm">{i.quantity} × {i.product_name}</p>
              <p className="text-sm font-semibold">{formatMWK(i.unit_price_mwk * i.quantity)}</p>
            </div>
          ))}
          <div className="flex justify-between pt-3">
            <span className="text-muted-foreground">Total</span>
            <span className="font-display font-bold text-xl">{formatMWK(order.total_mwk)}</span>
          </div>
          <div className="space-y-1 border-t border-border/60 pt-3 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>{formatMWK(order.subtotal_mwk)}</span>
            </div>
            {order.delivery_fee_mwk > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Delivery</span>
                <span>{formatMWK(order.delivery_fee_mwk)}</span>
              </div>
            )}
            {(order.discount_mwk || 0) > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount{order.promo_code ? ` (${order.promo_code})` : ""}</span>
                <span>-{formatMWK(order.discount_mwk || 0)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Delivery */}
        <div className="rounded-2xl bg-background/50 border border-border/40 p-4 space-y-1 text-sm">
          <p><span className="text-muted-foreground">To:</span> {order.customer_name}</p>
          <p><span className="text-muted-foreground">Phone:</span> {order.customer_phone}</p>
          <p><span className="text-muted-foreground">Location:</span> {order.customer_location}</p>
          {order.notes && <p><span className="text-muted-foreground">Notes:</span> {order.notes}</p>}
        </div>

        {/* Payment */}
        {isOrderPayable(order.payment_status) && order.status !== "cancelled" && (
          <div className="rounded-2xl bg-gray-50 border border-gray-200 p-5 space-y-3">
            <p className="font-display font-bold text-lg">{paymentNotice?.tone === "error" ? "Payment not finished" : "Pay for your order"}</p>
            <p className="text-sm text-gray-600">
              {paymentNotice?.tone === "error"
                ? "Your order is saved. Tap below to try again."
                : <>Pay <span className="font-bold text-gray-900">{formatMWK(order.total_mwk)}</span> safely with PayChangu.</>}
            </p>
            <Button
              onClick={() =>
                redirectToPayChangu({
                  amount: order.total_mwk,
                  email: user?.email || "customer@wearsb.com",
                  firstName: order.customer_name.split(" ")[0] || "Customer",
                  lastName: order.customer_name.split(" ").slice(1).join(" ") || "",
                  txRef: buildSbPaymentRef(order.id),
                  callbackUrl: `${window.location.origin}/orders/${order.id}?payment=callback`,
                  returnUrl: `${window.location.origin}/orders/${order.id}?payment=complete`,
                  title: `Order #${order.id.slice(0, 8).toUpperCase()}`,
                  description: "SB order payment",
                })
              }
              className="w-full rounded-full py-3 font-semibold"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              {paymentNotice?.tone === "error" ? "Try payment again" : `Pay ${formatMWK(order.total_mwk)} now`}
            </Button>
            <p className="text-xs text-gray-500 text-center">Airtel Money, TNM Mpamba, Visa, Mastercard. Your order is saved if payment fails.</p>
            <p className="text-xs text-muted-foreground text-center">Ref: <span className="font-bold">{buildSbPaymentRef(order.id)}</span></p>
          </div>
        )}

        {order.status === "delivered" && (
          <div className="rounded-2xl bg-primary/5 border border-primary/20 p-5 space-y-3">
            <p className="font-display font-bold text-lg">Thanks for shopping SB</p>
            <p className="text-sm text-gray-600">Love your order? Send us a photo or feedback on WhatsApp. Need help with size or quality? We are here.</p>
            <Button asChild variant="whatsapp" size="sm">
              <a href={buildWhatsAppLink(`Hi SB, I just received order #${order.id.slice(0,8).toUpperCase()}. Here's my feedback:`)} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" /> Share feedback
              </a>
            </Button>
          </div>
        )}

        <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3">
          <p className="font-semibold text-sm">Need anything else?</p>
          <p className="text-xs text-gray-600">
            Shop more tees, vests, shirts, or shorts. 14 day size exchange on eligible items. 30 day quality cover for faults.
          </p>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm" className="text-xs">
              <Link to="/shop">Shop more</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="text-xs">
              <Link to="/returns">Returns</Link>
            </Button>
          </div>
        </div>

        <Button asChild variant="outlineGlow" className="w-full">
              <a href={buildWhatsAppLink(`Hi SB, I'm checking on order #${order.id.slice(0,8).toUpperCase()}.`)} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="h-4 w-4" /> Chat about this order
          </a>
        </Button>
      </div>
    </div>
  );
};

export default OrderDetailPage;
