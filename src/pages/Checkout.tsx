import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { formatMWK } from "@/data/products";
import { SEO, defaultSEO } from "@/components/SEO";
import { useLoyalty } from "@/hooks/useLoyalty";
import { useReferral } from "@/hooks/useReferral";
import { DeliveryOptions } from "@/components/DeliveryOptions";
import { StorefrontTrustStrip } from "@/components/StorefrontTrustStrip";
import { type DeliveryOption } from "@/lib/deliveryRules";
import { getDeliveryOptions, FREE_DELIVERY_THRESHOLD } from "@/lib/deliveryRules";
import { buildSbPaymentRef } from "@/lib/paymentRefs";
import { ArrowLeft, Check, Loader2, CreditCard, Zap, Gift, ShoppingBag, Truck } from "lucide-react";
import { SB_BRAND_ID } from "@/lib/adminBrand";
import { trackSbEvent } from "@/lib/analytics";

const Checkout = () => {
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const { loyalty, program, redeemPoints } = useLoyalty(user?.id, user?.email);
  useReferral();

  const [formData, setFormData] = useState(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("sb_shipping") : null;
    const parsed = saved ? JSON.parse(saved) : {};
    return {
      name: user?.user_metadata?.full_name || user?.email?.split("@")[0] || parsed.name || "",
      phone: user?.user_metadata?.phone || parsed.phone || "",
      email: user?.email || parsed.email || "",
      location: parsed.location || "",
      deliveryNote: parsed.deliveryNote || "",
    };
  });
  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryOption | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState<{ code: string; discount: number } | null>(null);
  const [usePoints, setUsePoints] = useState(false);
  const [stockMap, setStockMap] = useState<Map<string, number>>(new Map());
  const [step, setStep] = useState(0);
  const paymentMethod = "paychangu";

  useEffect(() => {
    if (items.length > 0) trackSbEvent('begin_checkout', { items: items.length, value: total });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  // Fetch inventory for cart items
  useEffect(() => {
    if (items.length === 0) return;
    const productIds = [...new Set(items.map(i => i.productId || i.productKey.split("-")[0]))];
    supabase.from("inventory").select("product_id, quantity").in("product_id", productIds)
      .then(({ data }) => {
        const map = new Map<string, number>();
        data?.forEach(i => map.set(i.product_id, i.quantity));
        setStockMap(map);
      })
      .catch((err) => console.warn("Failed to fetch stock:", err));
  }, [items]);

  // Calculate totals
  const deliveryFee = selectedDelivery?.fee ?? 0;
  const promoDiscount = promoApplied?.discount || 0;
  
  // Calculate loyalty discount. Points are only deducted when the order is
  // submitted, so this is a preview capped the same way the server caps it.
  const availablePoints = loyalty?.available_points || 0;
  const pointsStep = program?.points_to_redeem || 100;
  const rewardValue = program?.reward_value_mwk || 1000;
  const maxRedeemPercent = program?.max_redeem_percent || 50;
  const maxPreviewDiscount = program ? Math.floor((subtotal * maxRedeemPercent) / 100) : 0;
  const maxPreviewPoints = program
    ? Math.floor(maxPreviewDiscount / Math.max(rewardValue, 1)) * pointsStep
    : 0;
  const loyaltyPreviewPoints = usePoints
    ? Math.min(Math.floor(availablePoints / pointsStep) * pointsStep, maxPreviewPoints)
    : 0;
  const loyaltyDiscount = program
    ? Math.floor(loyaltyPreviewPoints / pointsStep) * rewardValue
    : 0;
   
  const totalDiscount = promoDiscount + loyaltyDiscount;
  const total = subtotal - totalDiscount + deliveryFee;

  // Real delivery rules, shown before payment. No invented rates or ETAs.
  const deliveryPreview = useMemo(() => {
    const location = formData.location.trim();
    return getDeliveryOptions(location.length >= 3 ? location : "Blantyre", subtotal);
  }, [formData.location, subtotal]);
  const selectedDeliverySummary = selectedDelivery
    ? `${selectedDelivery.label} · ${selectedDelivery.estimatedDays} · ${selectedDelivery.fee === 0 ? "Free" : formatMWK(selectedDelivery.fee)}`
    : null;

  const readyToPay = Boolean(
    (formData.name || "").trim() &&
      (formData.phone || "").trim() &&
      (formData.location || "").trim() &&
      selectedDelivery,
  );
  const currentStep = items.length === 0 ? 0 : readyToPay ? 2 : 1;

  // Keep the chosen delivery option valid as the location / basket change.
  useEffect(() => {
    if (items.length === 0) return;
    const trimmed = (formData.location || "").trim();
    if (trimmed.length < 3) return;
    const options = getDeliveryOptions(trimmed, subtotal);
    const available = options.filter((option) => option.isAvailable);
    if (available.length === 0) return;
    setSelectedDelivery((prev) => {
      const prevStillValid = Boolean(prev && available.some((option) => option.id === prev.id));
      return prevStillValid ? prev : available[0];
    });
  }, [formData.location, items.length, subtotal]);

  const applyPromo = async (code?: string) => {
    const promoToApply = (code || promoCode).trim();
    if (!promoToApply) return;
    try {
      const { data, error } = await supabase
        .from("promo_codes")
        .select("id, code, name, type, value, min_order, max_uses, used_count, start_date, end_date, is_active")
        .eq("brand_id", SB_BRAND_ID)
        .ilike("code", promoToApply)
        .eq("is_active", true)
        .maybeSingle();
      if (error || !data) {
        toast({ title: "Invalid code", variant: "destructive" });
        return;
      }

      const now = new Date();
      if (data.start_date && new Date(data.start_date) > now) {
        toast({ title: "Code not yet active", variant: "destructive" });
        return;
      }
      if (data.end_date && new Date(data.end_date) < now) {
        toast({ title: "Code expired", variant: "destructive" });
        return;
      }
      if (typeof data.max_uses === "number" && data.max_uses > 0 && (data.used_count || 0) >= data.max_uses) {
        toast({ title: "Code limit reached", variant: "destructive" });
        return;
      }
      const minOrder = Number(data.min_order || 0);
      if (minOrder > 0 && subtotal < minOrder) {
        toast({ title: `Minimum order is ${formatMWK(minOrder)}`, variant: "destructive" });
        return;
      }

      const rawValue = Number(data.value || 0);
      const type = String(data.type || "").toLowerCase();
      let disc = 0;
      if (type === "percentage" || type === "percent") {
        disc = Math.round(subtotal * (rawValue / 100));
      } else if (type === "fixed") {
        disc = Math.round(Math.min(rawValue, subtotal));
      } else {
        disc = Math.round(Math.min(rawValue, subtotal));
      }
      disc = Math.max(0, Math.min(disc, subtotal));

      if (disc <= 0) {
        toast({ title: "Code not applicable to this order", variant: "destructive" });
        return;
      }

      setPromoApplied({ code: data.code, discount: disc });
      toast({ title: "Promo applied!", description: `${formatMWK(disc)} saved` });
    } catch {
      toast({ title: "Invalid code", variant: "destructive" });
    }
  };

  // Auto-apply promo from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const promoFromUrl = params.get("promo");
    if (promoFromUrl && !promoApplied) {
      setPromoCode(promoFromUrl);
      applyPromo(promoFromUrl);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.location) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }
    if (items.length === 0) { toast({ title: "Your bag is empty", variant: "destructive" }); return; }

    // Validate phone number
    const cleanPhone = formData.phone.replace(/[^0-9]/g, "");
    if (cleanPhone.length < 7) {
      toast({ title: "Enter a valid phone number", description: "At least 7 digits (e.g., 888000000)", variant: "destructive" });
      return;
    }
    if (!selectedDelivery) {
      toast({
        title: "Choose your delivery",
        description: "Pick a delivery option to complete the order.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      // Verify stock availability (variant-level when selected, else product inventory)
      const variantIds = items.map(i => i.variantId).filter(Boolean) as string[];
      const productIds = items.map(i => i.productId || i.productKey.split("-")[0]);
      const [{ data: inventory }, { data: variantRows }] = await Promise.all([
        supabase.from("inventory").select("product_id, quantity").in("product_id", productIds),
        variantIds.length > 0
          ? supabase.from("sb_product_variants").select("id, stock_qty, reserved_qty").in("id", variantIds)
          : Promise.resolve({ data: [] as any[] }),
      ]);
      const inventoryMap = new Map<string, number>(
        (inventory || []).map((i) => [i.product_id, Number(i.quantity) || 0]),
      );
      const variantMap = new Map<string, number>(
        ((variantRows as any[]) || []).map((v: any) => [v.id, Math.max(0, (Number(v.stock_qty) || 0) - (Number(v.reserved_qty) || 0))]),
      );

      for (const item of items) {
        if (item.variantId) {
          const available = variantMap.get(item.variantId);
          if (available !== undefined && item.quantity > available) {
            toast({ title: "Stock issue", description: `${item.name} only has ${available} in stock for this size/color`, variant: "destructive" });
            setSubmitting(false);
            return;
          }
          continue;
        }
        const pid = item.productId || item.productKey.split("-")[0];
        const available = inventoryMap.get(pid);
        if (available !== undefined && item.quantity > available) {
          toast({ title: "Stock issue", description: `${item.name} only has ${available} in stock`, variant: "destructive" });
          setSubmitting(false);
          return;
        }
      }

      // Print Studio lines reserve blank tees at checkout. Check availability
      // before creating the order so a shortage never leaves a half-made order.
      const printItems = items.filter((item) => item.print);
      const printPayload = printItems.map((item) => ({
        design_id: item.print?.designId || null,
        moment_key: item.print?.momentKey || "other",
        design_name: item.print?.designName || item.name,
        tshirt_style: item.print?.tshirtStyle || "Standard",
        tshirt_colour: item.print?.tshirtColour || "Black",
        size: item.print?.size || "M",
        cloth_type: item.print?.clothType || "100% Cotton",
        print_method_key: item.print?.printMethodKey || "organic",
        print_method_name: item.print?.printMethodName || "Organic Print",
        print_method_price_mwk: item.print?.methodSurchargeMwk ?? 0,
        garment_type_key: item.print?.garmentTypeKey || "standard",
        garment_type_name: item.print?.garmentTypeName || item.print?.tshirtStyle || "Standard",
        garment_price_adjustment_mwk: item.print?.garmentSurchargeMwk ?? 0,
        print_area: item.print?.printArea || "front",
        artwork_url: item.print?.artworkUrl || null,
        artwork_name: item.print?.artworkName || null,
        artwork_fee_mwk: item.print?.artworkFeeMwk ?? 0,
        artwork_scale: item.print?.artworkScale ?? 1,
        artwork_offset_x: item.print?.artworkOffsetX ?? 0,
        artwork_offset_y: item.print?.artworkOffsetY ?? 0,
        artwork_rotation: item.print?.artworkRotation ?? 0,
        quantity: item.quantity,
        unit_price_mwk: item.price,
        line_total_mwk: item.lineTotalMwk ?? item.price * item.quantity,
        personalisation: item.print?.personalisation || {},
        group_people: item.print?.groupPeople || [],
        preview_snapshot: {
          designSlug: item.print?.designSlug,
          previewBg: item.print?.previewBg,
          previewAccent: item.print?.previewAccent,
          previewText: item.print?.previewText,
          basePriceMwk: item.print?.basePriceMwk,
          discountPct: item.print?.discountPct,
          clothType: item.print?.clothType || "100% Cotton",
          printMethodKey: item.print?.printMethodKey || "organic",
          printMethodName: item.print?.printMethodName || "Organic Print",
          methodSurchargeMwk: item.print?.methodSurchargeMwk ?? 0,
          garmentTypeKey: item.print?.garmentTypeKey || "standard",
          garmentTypeName: item.print?.garmentTypeName || item.print?.tshirtStyle || "Standard",
          garmentSurchargeMwk: item.print?.garmentSurchargeMwk ?? 0,
          printArea: item.print?.printArea || "front",
          artworkUrl: item.print?.artworkUrl || null,
          artworkName: item.print?.artworkName || null,
          artworkFeeMwk: item.print?.artworkFeeMwk ?? 0,
          artworkDpi: item.print?.artworkDpi ?? null,
          artworkScale: item.print?.artworkScale ?? 1,
          artworkOffsetX: item.print?.artworkOffsetX ?? 0,
          artworkOffsetY: item.print?.artworkOffsetY ?? 0,
          artworkRotation: item.print?.artworkRotation ?? 0,
          textColor: item.print?.textColor || null,
          textScale: item.print?.textScale ?? 1,
          fontFamily: item.print?.fontFamily || "display",
          rush: item.print?.rush || false,
          eventDate: item.print?.eventDate || null,
        },
      }));

      if (printItems.length > 0) {
        const { data: availability, error: availabilityError } = await (supabase as any).rpc(
          "check_sb_print_availability",
          { p_items: printPayload },
        );
        if (availabilityError) {
          toast({
            title: "Could not check blank stock",
            description: availabilityError.message,
            variant: "destructive",
          });
          setSubmitting(false);
          return;
        }
        if (!availability?.ok) {
          toast({
            title: "Blank stock unavailable",
            description: availability?.message || "Please choose another tee option.",
            variant: "destructive",
          });
          setSubmitting(false);
          return;
        }
      }

      // Redeem points on the server right before the order is created. The
      // returned discount is authoritative; the preview above only mirrors the
      // same caps so the customer knows what to expect.
      let redeemedDiscount = 0;
      if (usePoints && loyaltyPreviewPoints > 0) {
        const redemption = await redeemPoints(loyaltyPreviewPoints, subtotal);
        if (!redemption.success) {
          toast({
            title: "Could not apply rewards",
            description: redemption.error || "Try again without points.",
            variant: "destructive",
          });
          setSubmitting(false);
          return;
        }
        redeemedDiscount = redemption.discount;
      }

      const finalDiscount = Math.min(subtotal, promoDiscount + redeemedDiscount);
      const finalTotal = Math.max(0, subtotal - finalDiscount + deliveryFee);

      // Create order. The id is generated here so signed-out customers never
      // need SELECT permission on orders just to read the row back.
      const orderId = crypto.randomUUID();
      const customerEmail = formData.email.trim().toLowerCase();
      const { error } = await supabase.from("orders").insert({
        id: orderId,
        user_id: user?.id,
        brand_id: SB_BRAND_ID,
        customer_name: formData.name,
        customer_phone: formData.phone,
        customer_email: customerEmail || null,
        customer_location: formData.location,
        notes: formData.deliveryNote,
        subtotal_mwk: subtotal,
        delivery_fee_mwk: deliveryFee,
        discount_mwk: finalDiscount,
        promo_code: promoApplied?.code || null,
        total_mwk: finalTotal,
        payment_method: paymentMethod,
        status: "new",
      });

      if (error) throw error;

      // Send order confirmation (email to real address if provided; WhatsApp remains primary).
      try {
        await fetch("/api/order-notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId,
            type: "confirmation",
            phone: cleanPhone,
          }),
        });
      } catch (e) {
        console.warn("Order notification failed (non-critical):", e);
      }

      // Add order items
      const orderItems = items.map(item => ({
        order_id: orderId,
        brand_id: SB_BRAND_ID,
        product_key: item.productKey,
        product_name: item.name,
        unit_price_mwk: item.price,
        quantity: item.quantity,
        variant_id: item.variantId || null,
        size_label: item.sizeLabel || null,
        color: item.color || null,
      }));
      await supabase.from("order_items").insert(orderItems);

      // Print Studio orders feed the existing checkout, then attach production
      // metadata and reserve blank stock through a brand-scoped RPC.
      if (printItems.length > 0) {
        const eventDates = printItems
          .map((item) => item.print?.eventDate)
          .filter((value): value is string => Boolean(value))
          .sort();
        const { error: printError } = await (supabase as any).rpc("create_sb_print_order", {
          p_order_id: orderId,
          p_event_date: eventDates[0] || null,
          p_rush: printItems.some((item) => item.print?.rush),
          p_custom: printItems.some((item) => item.print?.isCustom),
          p_items: printPayload,
        });
        if (printError) {
          // A race can still exhaust stock between the check and reservation.
          // Keep an auditable cancelled order instead of an unpaid print order.
          await (supabase as any).rpc("cancel_sb_print_checkout_order", { p_order_id: orderId });
          throw printError;
        }
      }

      // Points are awarded by the admin payment transition (award_loyalty_for_order),
      // never at order creation, so unpaid orders earn nothing.

      // Save shipping info for next time
      try {
        localStorage.setItem("sb_shipping", JSON.stringify({
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          location: formData.location,
        }));
      } catch { /* best-effort: ignore */ }

      const orderRef = orderId.slice(0, 8).toUpperCase();
      const txRef = buildSbPaymentRef(orderId);

      trackSbEvent("purchase", {
        order_id: orderId,
        value: finalTotal,
        currency: "MWK",
        items: items.length,
        payment_method: paymentMethod,
        has_print: items.some((i) => Boolean(i.print)),
      });

      // PayChangu online payment, redirect via form POST (no secret key exposed)
      clear();
      const { redirectToPayChangu } = await import("@/lib/paychangu");
      redirectToPayChangu({
        amount: finalTotal,
        currency: "MWK",
        email: customerEmail || `${cleanPhone}@streetwear-blantyre.vercel.app`,
        firstName: formData.name.split(" ")[0],
        lastName: formData.name.split(" ").slice(1).join(" ") || "",
        txRef,
        callbackUrl: `${window.location.origin}/orders/${orderId}?payment=callback`,
        returnUrl: `${window.location.origin}/orders/${orderId}?payment=complete`,
        title: "SB Order",
        description: `Order #${orderRef}`,
      });
      // Browser navigates to PayChangu via form submit, no code after this runs
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container py-12 text-center">
        <CreditCard className="h-12 w-12 mx-auto text-gray-500 mb-4" />
        <p className="sb-ui-label text-gray-500 mb-2">Streetwear Blantyre by Onlinegy</p>
        <h2 className="sb-section-title text-[#0a0a0a] mb-2">Your bag is empty</h2>
        <p className="text-gray-600 mb-6">Add a piece to your bag before checking out.</p>
        <div className="flex gap-3 justify-center">
          <Button asChild className="rounded-none bg-[#0a0a0a] text-white hover:bg-[#262626]"><Link to="/shop">Shop all</Link></Button>
          <Button asChild variant="outline" className="rounded-none border-black/20 text-[#0a0a0a] hover:border-[#0a0a0a]"><Link to="/collections">Browse collections</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4 sm:py-8 max-w-2xl">
      <SEO {...defaultSEO.checkout} />
      <Link to="/shop" className="inline-flex items-center gap-2 text-sm text-gray-600 mb-4">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      <p className="sb-ui-label text-gray-500 mb-2">Streetwear Blantyre by Onlinegy</p>
      <h1 className="sb-section-title text-[#0a0a0a] mb-5">Checkout</h1>

      {items.length > 0 && (
        <div className="mb-5 border border-black/10 bg-gray-50 p-3 text-[12px] leading-relaxed text-gray-700">
          <p className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-900">
            <Truck className="h-3.5 w-3.5 text-primary" /> Delivery, upfront
          </p>
          <p>
            {subtotal >= FREE_DELIVERY_THRESHOLD
              ? `Your bag is over ${formatMWK(FREE_DELIVERY_THRESHOLD)}, so standard delivery is free. Express keeps a small surcharge.`
              : `Standard delivery is charged at a flat rate. Blantyre orders can arrive the same day; other areas in Malawi take longer.`}
          </p>
          <p className="mt-1 text-gray-600">
            {formData.location.trim().length >= 3
              ? selectedDeliverySummary
                ? `Selected: ${selectedDeliverySummary}`
                : `Available here: ${deliveryPreview.map((option) => `${option.label} (${option.estimatedDays}, ${option.fee === 0 ? "Free" : formatMWK(option.fee)})`).join(' · ')}`
              : "Enter your area below to see the exact fee and timing."}
          </p>
        </div>
      )}

      {items.length > 0 && (
        <ol className="mb-6 flex items-center gap-2" aria-label="Checkout progress">
          {(["Bag", "Details", "Pay"] as const).map((label, index) => {
            const state = index < currentStep ? "done" : index === currentStep ? "active" : "todo";
            return (
              <li key={label} className="flex min-w-0 items-center gap-2 flex-1 last:flex-none">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center  border text-[11px] font-bold ${
                    state === "done"
                      ? "border-gray-900 bg-gray-900 text-white"
                      : state === "active"
                        ? "border-gray-900 bg-white text-gray-900"
                        : "border-gray-200 bg-white text-gray-400"
                  }`}
                >
                  {state === "done" ? <Check className="h-3.5 w-3.5" /> : index + 1}
                </span>
                <span className={`text-[10px] font-bold uppercase tracking-[0.12em] ${state === "todo" ? "text-gray-400" : "text-gray-900"}`}>
                  {label}
                </span>
                {index < 2 && <span className={`ml-1 h-px flex-1 ${index < currentStep ? "bg-gray-900" : "bg-gray-200"}`} aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Contact Info */}
        <div className="bg-gray-50  p-4 sm:p-5">
          <h2 className="font-semibold mb-3">Your details</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs" htmlFor="checkout-name">Full name *</Label>
              <Input
                id="checkout-name"
                name="name"
                autoComplete="name"
                autoCapitalize="words"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                placeholder="Full name"
                required
              />
            </div>
            <div>
              <Label className="text-xs" htmlFor="checkout-phone">WhatsApp / phone number *</Label>
              <Input
                id="checkout-phone"
                name="tel"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={formData.phone}
                onChange={e => setFormData({...formData, phone: e.target.value})}
                placeholder="0991234567"
                required
              />
            </div>
          </div>
          <div className="mt-3">
            <Label className="text-xs" htmlFor="checkout-email">Email for order updates (optional)</Label>
            <Input
              id="checkout-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
              placeholder="you@example.com"
            />
            <p className="mt-1 text-[11px] text-gray-500">We’ll send updates by WhatsApp and email (if provided).</p>
          </div>
        </div>

        {/* Delivery */}
        <div className="bg-gray-50  p-4 sm:p-5">
          <h2 className="font-semibold mb-3">Delivery</h2>
          <div className="space-y-3">
            <div>
              <Label className="text-xs" htmlFor="checkout-location">Location / area *</Label>
              <Input
                id="checkout-location"
                name="address-level2"
                autoComplete="address-level2"
                value={formData.location}
                onChange={e => setFormData({...formData, location: e.target.value})}
                placeholder="Area 9, Blantyre"
                required
              />
            </div>
            {formData.location.trim().length >= 3 ? (
              <DeliveryOptions
                selectedOption={selectedDelivery}
                onSelect={setSelectedDelivery}
                location={formData.location}
                subtotal={subtotal}
              />
            ) : (
              <p className="text-xs text-gray-500">Enter your area to see delivery options.</p>
            )}
          </div>
        </div>

        {/* Payment */}
        <div className="bg-gray-50  p-4 sm:p-5">
          <h2 className="font-semibold mb-3">Payment</h2>
          <div className="bg-white border border-gray-200  p-4 flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
              <CreditCard className="h-5 w-5 text-gray-900" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-gray-900">Pay securely with PayChangu</p>
              <p className="mt-1 text-xs text-gray-600">Mobile money or card. You’ll return here after payment.</p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                {["Airtel Money", "TNM Mpamba", "Visa", "Mastercard"].map((m) => (
                  <span key={m} className=" bg-gray-100 px-2 py-0.5 font-medium text-gray-700">{m}</span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Loyalty Points - only show if logged in and has points */}
        {user && loyalty && loyalty.available_points >= (program?.points_to_redeem || 100) && (
          <div className="bg-amber-50 border border-amber-200  p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-amber-600" />
                <div>
                  <p className="font-medium text-sm">Use Rewards Points</p>
                  <p className="text-xs text-gray-600">{loyalty.available_points} points available</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUsePoints((prev) => !prev)}
                className={`py-1.5 px-3 rounded-lg text-sm font-medium ${
                  usePoints 
                    ? "bg-green-500 text-gray-900"
                    : "bg-amber-500 text-gray-900 hover:bg-amber-600"
                }`}
              >
                {usePoints ? "Points on" : "Use Points"}
              </button>
            </div>
            {loyaltyDiscount > 0 && (
              <p className="text-xs text-green-600 mt-2">
                {loyaltyPreviewPoints} points will save {formatMWK(loyaltyDiscount)} on this order.
              </p>
            )}
          </div>
        )}

        {/* Promo */}
        <details className="bg-gray-50  p-4 group">
          <summary className="cursor-pointer list-none text-sm font-medium text-gray-800 flex items-center justify-between">
            <span>Promo code</span>
            <span className="text-xs text-gray-500 group-open:hidden">Add</span>
          </summary>
          <div className="flex gap-2 mt-3">
            <Input
              value={promoCode}
              onChange={e => setPromoCode(e.target.value)}
              placeholder="Enter code"
              className="flex-1"
            />
            <Button type="button" variant="outline" onClick={() => applyPromo()}>Apply</Button>
          </div>
          {promoApplied && <p className="mt-2 text-xs text-green-700">Applied: {promoApplied.code}</p>}
        </details>

        {/* Order Summary */}
        <div className="bg-white border border-gray-200  p-4 sm:p-5 space-y-3">
          <h2 className="font-semibold">Order Summary</h2>
          <div className="space-y-1.5 text-xs divide-y divide-gray-200">
            {items.map((item, idx) => {
              const pid = item.productId || item.productKey.split("-")[0];
              const stock = stockMap.get(pid);
              const lowStock = stock !== undefined && stock <= 5;
              return (
                <div key={idx} className="flex items-center justify-between py-2 first:pt-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="truncate">{item.quantity} x {item.name}</span>
                    {lowStock && (
                      <span className="shrink-0 text-[10px] text-gray-600 font-medium">Only {stock} left</span>
                    )}
                  </div>
                  <span className="shrink-0 ml-2">{formatMWK(item.lineTotalMwk ?? item.price * item.quantity)}</span>
                </div>
              );
            })}
          </div>
          <div className="space-y-1.5 text-sm pt-2 border-t border-gray-200">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>{formatMWK(subtotal)}</span>
            </div>
            {promoDiscount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Promo ({promoApplied?.code})</span>
                <span>{formatMWK(promoDiscount)} off</span>
              </div>
            )}
            {loyaltyDiscount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Rewards Points</span>
                <span>{formatMWK(loyaltyDiscount)} off</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>
                Delivery
                {selectedDelivery && (
                  <span className="ml-1 text-xs text-gray-600">
                    ({selectedDelivery.label}: {selectedDelivery.id === "same_day"
                      ? "today"
                      : selectedDelivery.estimatedDays})
                  </span>
                )}
              </span>
              <span>{deliveryFee === 0 ? "Free" : formatMWK(deliveryFee)}</span>
            </div>
            <div className="border-t border-gray-200 pt-2 flex justify-between font-bold text-lg">
              <span>Total</span>
              <span>{formatMWK(total)}</span>
            </div>
          </div>
        </div>

        <StorefrontTrustStrip compact />

        <details className=" border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600 group">
          <summary className="cursor-pointer list-none font-medium text-gray-800 flex items-center justify-between">
            <span>Before you pay</span>
            <span className="text-xs text-gray-500 group-open:hidden">View</span>
          </summary>
          <div className="mt-3 space-y-1.5 text-xs text-gray-600">
            <p>Check size, location, and phone number.</p>
            <p>14 day size exchange. 30 day quality cover for eligible faults. <Link to="/returns" className="font-semibold text-primary hover:underline">Returns</Link> · <Link to="/warranty" className="font-semibold text-primary hover:underline">Quality cover</Link></p>
            <p>Need help? <a href="https://wa.me/265884565963" target="_blank" rel="noopener noreferrer" onClick={() => trackSbEvent("whatsapp_click", { source: "checkout" })} className="font-semibold text-primary hover:underline">WhatsApp +265 884 565 963</a></p>
          </div>
        </details>

        <div className="sticky bottom-0 z-10 mt-4 border-t border-gray-200 bg-white/95 p-3 backdrop-blur sm:p-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <Button
            type="submit"
            disabled={submitting}
            variant="hero"
            className="w-full min-h-12 text-base"
          >
            {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : (
              <>Pay {formatMWK(total)} <Zap className="h-5 w-5 ml-2" /></>
            )}
          </Button>
          <p className="mt-2 text-center text-[11px] text-gray-500">Secure payment via PayChangu</p>
        </div>
      </form>
    </div>
  );
};

export default Checkout;

