import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { useProducts } from "@/hooks/useProducts";
import { supabase } from "@/integrations/supabase/client";
import { trackSbEvent } from "@/lib/analytics";
import { formatMWK } from "@/data/products";
import { Button } from "@/components/ui/button";
import { SEO } from "@/components/SEO";
import { PageSkeleton } from "@/components/Skeletons";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { redirectToPayChangu } from "@/lib/paychangu";
import { buildSbPaymentRef } from "@/lib/paymentRefs";
import { isOrderPayable } from "@/lib/paymentStatus";
import { safePrintArtworkUrl } from "@/lib/sbPrintUpload";
import { PRINT_PRODUCTION_STEPS } from "@/data/sbPrintStudio";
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
  product_key: string;
  product_name: string;
  unit_price_mwk: number;
  quantity: number;
}

interface PrintOrderRow {
  id: string;
  print_ref: string;
  production_status: string;
  event_date: string | null;
  estimated_completion_date: string | null;
  rush: boolean;
  assigned_partner: string | null;
}

interface PrintItemRow {
  id: string;
  design_name: string;
  moment_key: string;
  tshirt_style: string;
  tshirt_colour: string;
  size: string;
  cloth_type: string | null;
  print_method_key: string | null;
  print_method_name: string | null;
  garment_type_key: string | null;
  garment_type_name: string | null;
  print_area: string | null;
  artwork_url: string | null;
  artwork_name: string | null;
  proof_status: string | null;
  proof_note?: string | null;
  proof_reviewed_at?: string | null;
  quantity: number;
  personalisation: Record<string, string> | null;
  group_people: Array<Record<string, string>> | null;
  preview_snapshot: Record<string, any> | null;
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
  const { add: addToCart } = useCart();
  const { products } = useProducts();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [items, setItems] = useState<ItemRow[]>([]);
  const [printOrder, setPrintOrder] = useState<PrintOrderRow | null>(null);
  const [printItems, setPrintItems] = useState<PrintItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [paymentNotice, setPaymentNotice] = useState<{ tone: "success" | "pending" | "error"; text: string } | null>(null);
  const [proofNotes, setProofNotes] = useState<Record<string, string>>({});
  const [reviewingProofId, setReviewingProofId] = useState<string | null>(null);
  const paymentParam = searchParams.get("payment");
  const verifiedRef = useRef(false);

  useEffect(() => {
    if (!id || !user) return;
    let cancelled = false;

    (async () => {
      const [o, i] = await Promise.all([
        supabase.from("orders").select("*").eq("id", id).maybeSingle(),
        supabase.from("order_items").select("id, product_key, product_name, unit_price_mwk, quantity").eq("order_id", id),
      ]);
      if (cancelled) return;
      setOrder(o.data as any);
      setItems(i.data ?? []);
      setLoading(false);

      if (!o.data) return;
      const { data: production } = await (supabase as any)
        .from("sb_print_orders")
        .select("*")
        .eq("order_id", id)
        .maybeSingle();
      if (cancelled || !production) return;
      setPrintOrder(production as PrintOrderRow);

      const { data: productionItems } = await (supabase as any)
        .from("sb_print_order_items")
        .select("*")
        .eq("print_order_id", production.id)
        .order("created_at", { ascending: true });
      if (!cancelled) setPrintItems((productionItems || []) as PrintItemRow[]);
    })();

    return () => {
      cancelled = true;
    };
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

  const handleProofReview = async (itemId: string, status: "approved" | "changes_requested") => {
    setReviewingProofId(itemId);
    try {
      const note = (proofNotes[itemId] || "").trim();
      const { data, error } = await (supabase as any).rpc("sb_review_print_proof", {
        p_order_item_id: itemId,
        p_status: status,
        p_note: note || null,
      });
      if (error) throw error;
      setPrintItems((current) =>
        current.map((item) =>
          item.id === itemId
            ? { ...item, proof_status: data?.proof_status || status, proof_note: data?.proof_note ?? (note || null), proof_reviewed_at: new Date().toISOString() }
            : item,
        ),
      );
      setPaymentNotice({
        tone: "success",
        text: status === "approved" ? "Artwork proof approved. SB can move it into production." : "Change request sent. SB will review your note.",
      });
    } catch (error: any) {
      setPaymentNotice({ tone: "error", text: error?.message || "Could not update proof status." });
    } finally {
      setReviewingProofId(null);
    }
  };

  const itemProducts = items.map((item) => {
    const key = item.product_key || "";
    const product = products.find((p) => key === p.id || key.startsWith(`${p.id}-`));
    const variantId = product && key.startsWith(`${product.id}-`) ? key.slice(product.id.length + 1) : "";
    return { item, product, variantId };
  });
  const buyAgain = (item: ItemRow, productId: string, variantId: string, name: string, price: number, image: string) => {
    addToCart(
      {
        productKey: `${productId}-${variantId}`,
        productId,
        name,
        price,
        image,
      },
      item.quantity,
    );
    trackSbEvent("buy_again", {
      order_id: order?.id,
      product_id: productId,
      name,
      value: price,
      quantity: item.quantity,
    });
  };

  if (authLoading || loading) return <PageSkeleton />;
  if (!user) {
    window.location.href = `/auth?redirect=/orders/${id}`;
    return null;
  }
  if (!order) return <div className="container py-14 text-center text-[12px] text-gray-500">Order not found.</div>;

  const idx = order.status === "cancelled" ? -1 : stepIndex(order.status);
  const printStepIndex = printOrder
    ? PRINT_PRODUCTION_STEPS.findIndex((step) => step.key === printOrder.production_status)
    : -1;

  return (
    <div className="container py-12 max-w-3xl">
      <SEO title={"Order " + (order?.id?.slice(0,8).toUpperCase() || "")} description="Track your SB order" />
      <Link to="/orders" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="h-4 w-4" /> All orders
      </Link>

      <div className="rounded-none bg-card border border-border/60 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Order ref</p>
            <h1 className="text-[20px] sm:text-[24px] font-black uppercase tracking-[-0.02em] leading-none">#{order.id.slice(0, 8).toUpperCase()}</h1>
            <p className="text-xs text-muted-foreground mt-1">{format(new Date(order.created_at), "PPPp")}</p>
          </div>
          <span className="px-3 py-1.5 rounded-none bg-gradient-brand text-gray-900 text-xs font-bold uppercase">{order.status}</span>
        </div>

        {paymentNotice && (
          <div
            className={`rounded-none border px-4 py-3 text-sm ${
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
          <div className="rounded-none border border-emerald-200 bg-emerald-50 p-5 space-y-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-none bg-emerald-600 text-white">
                <Check className="h-5 w-5" />
              </span>
              <p className="text-[16px] font-black uppercase tracking-[-0.01em] text-emerald-900">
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
                <a
                  href={buildWhatsAppLink(`Hi SB, I just paid for order #${order.id.slice(0, 8).toUpperCase()}. Here is my confirmation.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSbEvent("whatsapp_click", { source: "payment_confirmed", order_id: order.id })}
                >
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
                    <div className={`h-10 w-10 rounded-none flex items-center justify-center border-2 ${reached ? "bg-gradient-brand border-transparent text-gray-900" : "border-border text-muted-foreground"}`}>
                      <s.icon className="h-4 w-4" />
                    </div>
                    <p className={`text-xs ${reached ? "font-semibold" : "text-muted-foreground"}`}>{s.label}</p>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 h-1 bg-border rounded-none overflow-hidden">
              <div className="h-full bg-gradient-brand transition-all" style={{ width: `${((idx + 1) / steps.length) * 100}%` }} />
            </div>
          </div>
        )}

        {/* Print Studio production */}
        {printOrder && (
          <div className="rounded-none border border-primary/20 bg-primary/[0.03] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">SB Print Studio</p>
                <h2 className="text-[16px] font-black uppercase tracking-[-0.01em]">Production · {printOrder.print_ref}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {printOrder.estimated_completion_date
                    ? `Estimated completion: ${format(new Date(printOrder.estimated_completion_date), "PPP")}`
                    : "Production timing will be confirmed by SB."}
                  {printOrder.rush ? " · Rush production" : ""}
                </p>
              </div>
              <span className="bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
                {PRINT_PRODUCTION_STEPS.find((step) => step.key === printOrder.production_status)?.label || printOrder.production_status.replace(/_/g, " ")}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {PRINT_PRODUCTION_STEPS.filter((step) => step.key !== "completed").map((step, index) => {
                const reached = printStepIndex >= index;
                return (
                  <div key={step.key} className="text-center">
                    <div className={`mx-auto flex h-7 w-7 items-center justify-center rounded-none border text-[10px] font-bold ${reached ? "border-primary bg-primary text-white" : "border-border bg-white text-muted-foreground"}`}>
                      {reached ? <Check className="h-3.5 w-3.5" /> : index + 1}
                    </div>
                    <p className={`mt-1.5 text-[9px] leading-tight ${reached ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{step.label}</p>
                  </div>
                );
              })}
            </div>

            <div className="space-y-3 border-t border-primary/10 pt-4">
              {printItems.map((item) => {
                const details = Object.entries(item.personalisation || {}).filter(([, value]) => String(value || "").trim());
                const artworkHref = safePrintArtworkUrl(item.artwork_url);
                return (
                  <div key={item.id} className="rounded-xl border border-border/60 bg-white p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{item.quantity} × {item.design_name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.tshirt_style} · {item.tshirt_colour} · {item.size}
                          {item.cloth_type ? ` · ${item.cloth_type}` : ""}
                          {item.print_method_name ? ` · ${item.print_method_name}` : ""}
                          {item.print_area ? ` · ${item.print_area.replace("-", " ")}` : ""}
                          {item.artwork_url ? " · custom artwork" : ""}
                          {item.group_people && item.group_people.length > 1 ? ` · ${item.group_people.length} people` : ""}
                        </p>
                        {artworkHref && (
                          <a
                            href={artworkHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex text-xs font-semibold text-primary hover:underline"
                          >
                            View artwork{item.artwork_name ? ` · ${item.artwork_name}` : ""}
                          </a>
                        )}
                        {item.proof_status && item.proof_status !== "not_required" && (
                          <div className="mt-3 rounded-lg border border-border/60 bg-background/60 p-3 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Artwork proof</p>
                              <span className={`rounded-none px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
                                item.proof_status === "approved"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : item.proof_status === "changes_requested"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-gray-100 text-gray-700"
                              }`}>
                                {String(item.proof_status).replace(/_/g, " ")}
                              </span>
                            </div>
                            <div className="grid gap-1 text-[11px] text-muted-foreground sm:grid-cols-3">
                                <p><span className="font-medium text-foreground">1. Submitted:</span> {item.created_at ? new Date(item.created_at).toLocaleString() : "—"}</p>
                                <p><span className="font-medium text-foreground">2. Review:</span> {item.proof_reviewed_at ? new Date(item.proof_reviewed_at).toLocaleString() : "Waiting for your review"}</p>
                                <p><span className="font-medium text-foreground">3. Next:</span> {item.proof_status === "approved" ? "SB can produce this item" : item.proof_status === "changes_requested" ? "SB will update the proof" : "Approve or request changes"}</p>
                              </div>
                            {item.proof_note && (
                              <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Note:</span> {item.proof_note}</p>
                            )}
                            {(item.proof_status === "pending_review" || item.proof_status === "changes_requested" || item.proof_status === "approved") && (
                              <div className="space-y-2">
                                {item.proof_status !== "approved" && (
                                  <textarea
                                    value={proofNotes[item.id] ?? item.proof_note ?? ""}
                                    onChange={(e) => setProofNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                                    placeholder="Optional note for SB (changes, spelling, placement...)"
                                    className="w-full rounded-md border border-input bg-white px-3 py-2 text-xs"
                                    rows={2}
                                  />
                                )}
                                <div className="flex flex-wrap gap-2">
                                  {item.proof_status !== "approved" && (
                                    <Button size="sm" onClick={() => handleProofReview(item.id, "approved")} disabled={reviewingProofId === item.id}>
                                      {reviewingProofId === item.id ? "Saving..." : "Approve proof"}
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleProofReview(item.id, "changes_requested")}
                                    disabled={reviewingProofId === item.id}
                                  >
                                    {reviewingProofId === item.id ? "Saving..." : item.proof_status === "approved" ? "Request changes" : "Request changes"}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      {(item.preview_snapshot?.designSlug || item.moment_key) && (
                        <Button asChild variant="outline" size="sm">
                          <Link
                            to={
                              item.preview_snapshot?.designSlug
                                ? `/print-studio/design/${item.preview_snapshot.designSlug}?reorder=${item.id}`
                                : `/print-studio/${item.moment_key}`
                            }
                          >
                            Reorder
                          </Link>
                        </Button>
                      )}
                    </div>
                    {details.length > 0 && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {details.map(([key, value]) => `${key.replace(/[_-]+/g, " ")}: ${value}`).join(" · ")}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Items */}
        <div className="space-y-3">
          <h2 className="text-[14px] font-bold uppercase tracking-[0.04em]">Items</h2>
          {itemProducts.map(({ item, product, variantId }) => (
            <div key={item.id} className="flex items-start justify-between gap-3 py-2 border-b border-border/60 last:border-0">
              <div className="min-w-0">
                <p className="text-sm">{item.quantity} × {item.product_name}</p>
                {product && (
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold">
                    <Link to={`/product/${product.id}`} className="text-primary hover:underline">View piece</Link>
                    {(product.stock ?? 0) > 0 ? (
                      <button
                        type="button"
                        onClick={() => buyAgain(item, product.id, variantId, item.product_name, product.price, product.image)}
                        className="text-primary hover:underline"
                      >
                        Buy again
                      </button>
                    ) : (
                      <span className="font-normal text-gray-500">Currently unavailable</span>
                    )}
                  </div>
                )}
              </div>
              <p className="shrink-0 text-sm font-semibold">{formatMWK(item.unit_price_mwk * item.quantity)}</p>
            </div>
          ))}
          <div className="flex justify-between pt-3">
            <span className="text-muted-foreground">Total</span>
            <span className="text-[18px] font-black uppercase tracking-[-0.01em]">{formatMWK(order.total_mwk)}</span>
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
        <div className="rounded-none bg-background/50 border border-border/40 p-4 space-y-1 text-sm">
          <p><span className="text-muted-foreground">To:</span> {order.customer_name}</p>
          <p><span className="text-muted-foreground">Phone:</span> {order.customer_phone}</p>
          <p><span className="text-muted-foreground">Location:</span> {order.customer_location}</p>
          {order.notes && <p><span className="text-muted-foreground">Notes:</span> {order.notes}</p>}
        </div>

        {/* Payment */}
        {isOrderPayable(order.payment_status) && order.status !== "cancelled" && (
          <div className="rounded-none bg-gray-50 border border-gray-200 p-5 space-y-3">
            <p className="text-[16px] font-black uppercase tracking-[-0.01em]">{paymentNotice?.tone === "error" ? "Payment not finished" : "Pay for your order"}</p>
            <p className="text-sm text-gray-600">
              {paymentNotice?.tone === "error"
                ? "Your order is saved. Tap below to try again."
                : <>Pay <span className="font-bold text-gray-900">{formatMWK(order.total_mwk)}</span> safely with PayChangu.</>}
            </p>
            <Button
              onClick={() =>
                redirectToPayChangu({
                  amount: order.total_mwk,
                  email: user?.email || "customer@streetwear-blantyre.vercel.app",
                  firstName: order.customer_name.split(" ")[0] || "Customer",
                  lastName: order.customer_name.split(" ").slice(1).join(" ") || "",
                  txRef: buildSbPaymentRef(order.id),
                  callbackUrl: `${window.location.origin}/orders/${order.id}?payment=callback`,
                  returnUrl: `${window.location.origin}/orders/${order.id}?payment=complete`,
                  title: `Order #${order.id.slice(0, 8).toUpperCase()}`,
                  description: "SB order payment",
                })
              }
              className="w-full rounded-none py-3 font-semibold"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              {paymentNotice?.tone === "error" ? "Try payment again" : `Pay ${formatMWK(order.total_mwk)} now`}
            </Button>
            <p className="text-xs text-gray-500 text-center">Airtel Money, TNM Mpamba, Visa, Mastercard. Your order is saved if payment fails.</p>
            <p className="text-xs text-muted-foreground text-center">Ref: <span className="font-bold">{buildSbPaymentRef(order.id)}</span></p>
          </div>
        )}

        {order.status === "delivered" && (
          <div className="rounded-none bg-primary/5 border border-primary/20 p-5 space-y-3">
            <p className="text-[16px] font-black uppercase tracking-[-0.01em]">Thanks for shopping SB</p>
            <p className="text-sm text-gray-600">
              Wearing it? Leave a real review on the piece below, or send us feedback on WhatsApp.
              Size or quality issue? Message us within 14 days for an exchange or 30 days for a fault.
            </p>
            {itemProducts.filter((entry) => entry.product).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {itemProducts
                  .filter((entry) => entry.product)
                  .slice(0, 4)
                  .map(({ item, product }) => (
                    <Button asChild key={item.id} variant="outline" size="sm" className="text-[11px]">
                      <Link to={`/product/${product!.id}#reviews`}>Review {product!.name}</Link>
                    </Button>
                  ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="whatsapp" size="sm">
                <a
                  href={buildWhatsAppLink(`Hi SB, I just received order #${order.id.slice(0,8).toUpperCase()}. Here's my feedback:`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSbEvent("whatsapp_click", { source: "order_delivered", order_id: order.id })}
                >
                  <MessageCircle className="h-4 w-4" /> Share feedback
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/returns">Returns help</Link>
              </Button>
            </div>
          </div>
        )}

        <div className="rounded-none border border-gray-200 bg-white p-5 space-y-3">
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
              <a
                href={buildWhatsAppLink(`Hi SB, I'm checking on order #${order.id.slice(0,8).toUpperCase()}.`)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSbEvent("whatsapp_click", { source: "order_detail", order_id: order.id })}
              >
            <MessageCircle className="h-4 w-4" /> Chat about this order
          </a>
        </Button>
      </div>
    </div>
  );
};

export default OrderDetailPage;
