import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
} from "lucide-react";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PrintDesignPreview } from "@/components/print-studio/PrintDesignPreview";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { formatMWK } from "@/data/products";
import {
  DEFAULT_PRINT_CLOTH_TYPE,
  MOMENT_FIELDS,
  PRINT_TSHIRT_COLOURS,
  PRINT_TSHIRT_SIZES,
  PRINT_TSHIRT_STYLES,
  buildPrintShareToken,
  calculatePrintLineTotal,
  calculatePrintUnitPrice,
  estimateCompletionDate,
  getPrintClothTypes,
  getPrintMethodsForCloth,
  getPrintMoment,
  resolvePrintMethod,
  type PrintField,
  type PrintMomentKey,
} from "@/data/sbPrintStudio";
import { usePrintDesign, usePrintMethods, usePrintPricing } from "@/hooks/useSbPrintStudio";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const selectClass =
  "flex h-11 w-full rounded-none border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

const prettifyKey = (key: string) =>
  key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const PrintDesignDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const reorderId = searchParams.get("reorder");
  const shareToken = searchParams.get("share");
  const { design, loading } = usePrintDesign(slug);
  const { pricing } = usePrintPricing();
  const { methods } = usePrintMethods();
  const { add } = useCart();
  const { user } = useAuth();

  const [style, setStyle] = useState<string>(PRINT_TSHIRT_STYLES[0]);
  const [colour, setColour] = useState<string>(PRINT_TSHIRT_COLOURS[0]);
  const [size, setSize] = useState<string>(PRINT_TSHIRT_SIZES[2]);
  const [clothType, setClothType] = useState<string>(DEFAULT_PRINT_CLOTH_TYPE);
  const [printMethodKey, setPrintMethodKey] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [personalisation, setPersonalisation] = useState<Record<string, string>>({});
  const [eventDate, setEventDate] = useState("");
  const [rush, setRush] = useState(false);
  const [groupMode, setGroupMode] = useState(false);
  const [groupNames, setGroupNames] = useState("");
  const [sharing, setSharing] = useState(false);
  const [reorderLoading, setReorderLoading] = useState(Boolean(reorderId));

  const moment = design ? getPrintMoment(design.momentKey) : undefined;
  const momentKey = (design?.momentKey || "other") as PrintMomentKey;

  const clothTypes = useMemo(() => getPrintClothTypes(methods), [methods]);
  const compatibleMethods = useMemo(
    () => getPrintMethodsForCloth(methods, clothType),
    [methods, clothType],
  );
  const selectedMethod = useMemo(
    () => resolvePrintMethod(methods, clothType, printMethodKey),
    [methods, clothType, printMethodKey],
  );

  const fields = useMemo<PrintField[]>(() => {
    if (!design) return [];
    const source = MOMENT_FIELDS[momentKey] || [];
    if (design.personalisationFields.length === 0) return source;
    return design.personalisationFields.map((field) => {
      return (
        source.find((candidate) => candidate.key === field.key) || {
          key: field.key,
          label: prettifyKey(field.key),
          placeholder: prettifyKey(field.key),
        }
      );
    });
  }, [design, momentKey]);

  useEffect(() => {
    if (!reorderId) return;
    let cancelled = false;
    setReorderLoading(true);
    (supabase as any)
      .from("sb_print_order_items")
      .select("*")
      .eq("id", reorderId)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled || !data) return;
        setStyle(data.tshirt_style || PRINT_TSHIRT_STYLES[0]);
        setColour(data.tshirt_colour || PRINT_TSHIRT_COLOURS[0]);
        setSize(data.size || PRINT_TSHIRT_SIZES[2]);
        setClothType(data.cloth_type || data.preview_snapshot?.clothType || DEFAULT_PRINT_CLOTH_TYPE);
        setPrintMethodKey(data.print_method_key || data.preview_snapshot?.printMethodKey || "");
        setQuantity(data.quantity || 1);
        setPersonalisation((data.personalisation as Record<string, string>) || {});
        setRush(Boolean(data.preview_snapshot?.rush));
        if (data.preview_snapshot?.eventDate) setEventDate(data.preview_snapshot.eventDate);
        const people = Array.isArray(data.group_people) ? data.group_people : [];
        if (people.length > 1) {
          setGroupMode(true);
          setGroupNames(
            people
              .map((person: Record<string, string>) => person.name || person.label || "")
              .filter(Boolean)
              .join("\n"),
          );
        }
        toast({ title: "Previous design loaded", description: "Check the details and add it to your bag." });
      })
      .finally(() => {
        if (!cancelled) setReorderLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reorderId]);

  useEffect(() => {
    if (!shareToken) return;
    let cancelled = false;
    setReorderLoading(true);
    (supabase as any)
      .rpc("get_sb_print_shared_design", { p_token: shareToken })
      .then(({ data }: { data: { payload?: Record<string, any> } | null }) => {
        if (cancelled || !data?.payload) return;
        const payload = data.payload;
        if (payload.style) setStyle(payload.style);
        if (payload.colour) setColour(payload.colour);
        if (payload.size) setSize(payload.size);
        if (payload.clothType) setClothType(payload.clothType);
        if (payload.printMethodKey) setPrintMethodKey(payload.printMethodKey);
        if (payload.quantity) setQuantity(payload.quantity);
        if (payload.personalisation) setPersonalisation(payload.personalisation);
        if (payload.eventDate) setEventDate(payload.eventDate);
        if (payload.rush) setRush(Boolean(payload.rush));
        const people = Array.isArray(payload.groupPeople) ? payload.groupPeople : [];
        if (people.length > 1) {
          setGroupMode(true);
          setGroupNames(
            people
              .map((person: Record<string, string>) => person.name || "")
              .filter(Boolean)
              .join("\n"),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setReorderLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [shareToken]);

  const groupList = useMemo(
    () =>
      groupMode
        ? groupNames
            .split(/\n|,/)
            .map((name) => name.trim())
            .filter(Boolean)
        : [],
    [groupMode, groupNames],
  );

  const effectiveQuantity = groupMode ? Math.max(groupList.length, 1) : quantity;

  useEffect(() => {
    if (selectedMethod && selectedMethod.key !== printMethodKey) {
      setPrintMethodKey(selectedMethod.key);
    }
  }, [selectedMethod, printMethodKey]);

  const pricingOptions = {
    rush,
    custom: false,
    baseOverride: design?.basePriceMwk ?? null,
    methodSurchargeMwk: selectedMethod?.priceAdjustmentMwk ?? 0,
  };
  const unitPricing = calculatePrintUnitPrice(pricing, effectiveQuantity, pricingOptions);
  const lineTotal = calculatePrintLineTotal(pricing, effectiveQuantity, pricingOptions);
  const averageUnit = Math.max(1, Math.round(lineTotal / effectiveQuantity));
  const completion = estimateCompletionDate(
    eventDate || undefined,
    pricing,
    rush,
    selectedMethod?.productionDaysExtra ?? 0,
  );
  const requiredMissing = fields.filter(
    (field) => field.required && !String(personalisation[field.key] || "").trim(),
  );
  const groupInvalid = groupMode && groupList.length < 2;

  const setField = (key: string, value: string) => {
    setPersonalisation((current) => ({ ...current, [key]: value }));
  };

  const handleAdd = () => {
    if (!design) return;
    if (requiredMissing.length > 0) {
      toast({
        title: "Finish your personalisation",
        description: `Add ${requiredMissing.map((field) => field.label.toLowerCase()).join(", ")} first.`,
        variant: "destructive",
      });
      return;
    }
    if (groupInvalid) {
      toast({
        title: "Add your group",
        description: "Enter at least two names, one per line.",
        variant: "destructive",
      });
      return;
    }
    if (eventDate && !completion.ok && !rush) {
      toast({
        title: "That date is too soon",
        description: `Standard production needs until ${completion.date.toLocaleDateString()}. Add rush production or choose a later date.`,
        variant: "destructive",
      });
      return;
    }

    const groupPeople = groupList.map((name) => ({ name }));
    const key = [
      "print",
      design.id,
      style,
      colour,
      size,
      clothType,
      selectedMethod?.key || "method",
      JSON.stringify(personalisation),
      groupPeople.map((person) => person.name).join("|"),
      eventDate,
      rush ? "rush" : "standard",
      Date.now(),
    ].join("-");

    add(
      {
        productKey: key,
        name: `SB Print Studio · ${design.name}`,
        price: averageUnit,
        image: "/images/sb/hero-campaign.jpg",
        lineTotalMwk: lineTotal,
        print: {
          designId: design.id,
          designSlug: design.slug,
          momentKey: design.momentKey,
          designName: design.name,
          tshirtStyle: style,
          tshirtColour: colour,
          size,
          clothType,
          printMethodKey: selectedMethod?.key,
          printMethodName: selectedMethod?.name,
          methodSurchargeMwk: selectedMethod?.priceAdjustmentMwk ?? 0,
          personalisation,
          groupPeople: groupPeople.length > 1 ? groupPeople : undefined,
          eventDate: eventDate || undefined,
          rush,
          basePriceMwk: unitPricing.base,
          discountPct: unitPricing.discount,
          rushFeeMwk: rush ? pricing.rushFeeMwk : 0,
          customFeeMwk: 0,
          previewBg: design.previewBg,
          previewAccent: design.previewAccent,
          previewText: design.previewText,
          pricing,
        },
      },
      effectiveQuantity,
    );

    window.dispatchEvent(new Event("sb:cart-open"));
    toast({
      title: "Added to your bag",
      description: `${design.name} · ${style} · ${colour} · ${size} · ${clothType} · ${selectedMethod?.name || "print method"}`,
    });
  };

  const handleShare = async () => {
    if (!design) return;
    setSharing(true);
    try {
      const token = buildPrintShareToken();
      const { error } = await (supabase as any).from("sb_print_saved_designs").insert({
        brand_id: "11111111-1111-1111-1111-111111111111",
        user_id: user?.id || null,
        share_token: token,
        design_id: design.id,
        moment_key: design.momentKey,
        payload: {
          designSlug: design.slug,
          designName: design.name,
          style,
          colour,
          size,
          clothType,
          printMethodKey: selectedMethod?.key,
          printMethodName: selectedMethod?.name,
          quantity: effectiveQuantity,
          personalisation,
          groupPeople: groupList.map((name) => ({ name })),
          eventDate,
          rush,
        },
      });
      if (error) throw error;
      const url = `${window.location.origin}/print-studio/shared/${token}`;
      try {
        await navigator.clipboard.writeText(url);
        toast({ title: "Share link copied", description: "Send it to your group so everyone sees the design." });
      } catch {
        toast({ title: "Share link ready", description: url });
      }
    } catch (error) {
      toast({
        title: "Could not save design",
        description: error instanceof Error ? error.message : "Try again.",
        variant: "destructive",
      });
    } finally {
      setSharing(false);
    }
  };

  if (loading || reorderLoading) {
    return (
      <div className="container py-24 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-primary" />
        <p className="mt-4 text-sm text-gray-500">Loading your design...</p>
      </div>
    );
  }

  if (!design) {
    return <Navigate to="/print-studio" replace />;
  }

  return (
    <div className="bg-[#fbfbfc] text-[#141414]">
      <SEO
        title={`${design.name} | SB Print Studio`}
        description={`Personalise the ${design.name} T-shirt by SB Print Studio. Add names, dates and details, then choose your colour and size.`}
        path={`/print-studio/design/${design.slug}`}
      />

      <div className="container py-8 sm:py-12">
        <Link
          to={`/print-studio/${design.momentKey}`}
          className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-gray-500 hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {moment?.label || design.momentKey} designs
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)] lg:gap-12">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <PrintDesignPreview
              name={design.name}
              previewBg={design.previewBg}
              previewAccent={design.previewAccent}
              previewText={design.previewText}
              personalisation={personalisation}
              colour={colour}
              className="bg-[#f1f1ee]"
            />
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[10px] font-bold uppercase tracking-[0.12em] text-gray-500">
              <div className="border border-black/[0.06] bg-white p-3">Live preview</div>
              <div className="border border-black/[0.06] bg-white p-3">Premium tee</div>
              <div className="border border-black/[0.06] bg-white p-3">Made in Malawi</div>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-primary">
              {moment?.label || design.momentKey} · SB Print Studio
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold leading-[0.95] tracking-[-0.03em] sm:text-5xl">
              {design.name}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-gray-600 sm:text-base">
              {design.description || "A personalised SB design made for your moment."}
            </p>

            <div className="mt-6 flex flex-wrap items-baseline gap-3">
              <span className="font-display text-3xl font-extrabold">{formatMWK(unitPricing.discounted)}</span>
              <span className="text-sm text-gray-500">per tee</span>
              {unitPricing.discount > 0 && (
                <span className="bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                  {unitPricing.discount}% group saving
                </span>
              )}
            </div>

            <div className="mt-8 space-y-6">
              {fields.length > 0 && (
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <h2 className="font-display text-xl font-bold">Personalise it</h2>
                  </div>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {fields.map((field) => (
                      <div key={field.key} className={field.key === "message" ? "sm:col-span-2" : undefined}>
                        <Label htmlFor={`field-${field.key}`} className="text-xs font-semibold">
                          {field.label} {field.required && <span className="text-primary">*</span>}
                        </Label>
                        {field.type === "select" ? (
                          <select
                            id={`field-${field.key}`}
                            className={selectClass}
                            value={personalisation[field.key] || ""}
                            onChange={(event) => setField(field.key, event.target.value)}
                          >
                            <option value="">Choose {field.label.toLowerCase()}</option>
                            {(field.options || []).map((option) => (
                              <option key={option} value={option}>{option}</option>
                            ))}
                          </select>
                        ) : field.key === "message" || field.key === "slogan" || field.key === "desired_wording" ? (
                          <Textarea
                            id={`field-${field.key}`}
                            value={personalisation[field.key] || ""}
                            onChange={(event) => setField(field.key, event.target.value)}
                            placeholder={field.placeholder}
                            rows={3}
                            className="mt-1 rounded-none"
                          />
                        ) : (
                          <Input
                            id={`field-${field.key}`}
                            type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
                            value={personalisation[field.key] || ""}
                            onChange={(event) => setField(field.key, event.target.value)}
                            placeholder={field.placeholder}
                            className="mt-1 rounded-none"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h2 className="font-display text-xl font-bold">Choose your tee</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label className="text-xs font-semibold">Style</Label>
                    <select className={selectClass} value={style} onChange={(event) => setStyle(event.target.value)}>
                      {PRINT_TSHIRT_STYLES.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label className="text-xs font-semibold">Colour</Label>
                    <select className={selectClass} value={colour} onChange={(event) => setColour(event.target.value)}>
                      {PRINT_TSHIRT_COLOURS.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mt-4">
                  <Label className="text-xs font-semibold">Size</Label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {PRINT_TSHIRT_SIZES.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setSize(option)}
                        className={cn(
                          "h-11 min-w-11 border px-3 text-xs font-bold transition-colors",
                          size === option
                            ? "border-[#141414] bg-[#141414] text-white"
                            : "border-gray-300 bg-white text-gray-700 hover:border-[#141414]",
                        )}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

                <div>
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-bold">Cloth & printing</h2>
                      <p className="mt-1 text-xs leading-relaxed text-gray-500">
                        Choose the fabric first. We only show print methods that suit it.
                      </p>
                    </div>
                    {selectedMethod && (
                      <span className="bg-[#141414] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
                        {selectedMethod.name}
                      </span>
                    )}
                  </div>
                  <div className="mt-4">
                    <Label className="text-xs font-semibold">Cloth type</Label>
                    <select className={selectClass} value={clothType} onChange={(event) => setClothType(event.target.value)}>
                      {clothTypes.map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mt-3 space-y-2">
                    {compatibleMethods.map((method) => {
                      const active = selectedMethod?.key === method.key;
                      return (
                        <button
                          key={method.key}
                          type="button"
                          onClick={() => setPrintMethodKey(method.key)}
                          className={cn(
                            "w-full border p-4 text-left transition-colors",
                            active ? "border-[#141414] bg-white" : "border-gray-300 bg-white hover:border-gray-500",
                          )}
                          aria-pressed={active}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <span className="flex items-center gap-2 text-sm font-bold">
                              <span className={cn("flex h-4 w-4 items-center justify-center rounded-full border", active ? "border-[#141414] bg-[#141414] text-white" : "border-gray-300")}>
                                {active && <Check className="h-2.5 w-2.5" />}
                              </span>
                              {method.name}
                            </span>
                            <span className="text-xs font-semibold text-gray-600">
                              {method.priceAdjustmentMwk > 0 ? `+${formatMWK(method.priceAdjustmentMwk)} per tee` : "Included"}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-gray-500">{method.description}</p>
                          <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400">
                            {method.clothTypes.length > 0 ? method.clothTypes.join(" · ") : "All cloth types"}
                            {method.productionDaysExtra > 0 ? ` · +${method.productionDaysExtra} day${method.productionDaysExtra === 1 ? "" : "s"}` : ""}
                          </p>
                        </button>
                      );
                    })}
                    {compatibleMethods.length === 0 && (
                      <div className="border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                        SB will confirm the best print method for this cloth on WhatsApp before production.
                      </div>
                    )}
                  </div>
                  <p className="mt-3 text-[11px] leading-relaxed text-gray-500">
                    Final blank and method are confirmed by SB before printing. Prices update with your selection.
                  </p>
                </div>

              <div className="border border-black/[0.08] bg-white p-4 sm:p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Users className="mt-0.5 h-5 w-5 text-primary" />
                    <div>
                      <p className="font-semibold">Group order</p>
                      <p className="mt-1 text-xs leading-relaxed text-gray-500">
                        Add one name per line. Group pricing applies automatically at 5, 10 and 20+ tees.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGroupMode((current) => !current)}
                    className={cn(
                      "shrink-0 border px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em]",
                      groupMode ? "border-primary bg-primary text-white" : "border-gray-300 bg-white text-gray-700",
                    )}
                    aria-pressed={groupMode}
                  >
                    {groupMode ? "Group on" : "Add group"}
                  </button>
                </div>
                {groupMode ? (
                  <div className="mt-4">
                    <Label htmlFor="group-names" className="text-xs font-semibold">Names</Label>
                    <Textarea
                      id="group-names"
                      value={groupNames}
                      onChange={(event) => setGroupNames(event.target.value)}
                      placeholder={"Tadiwa\nChisomo\nMpho\nThandi"}
                      rows={5}
                      className="mt-1 rounded-none"
                    />
                    <p className="mt-2 text-xs text-gray-500">
                      {groupList.length} {groupList.length === 1 ? "person" : "people"} entered. Same style, colour, and size for the group.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 flex items-center gap-3">
                    <Label className="text-xs font-semibold">Quantity</Label>
                    <div className="flex items-center border border-gray-300">
                      <button type="button" className="flex h-10 w-10 items-center justify-center hover:bg-gray-100" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity">
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-10 text-center text-sm font-bold">{quantity}</span>
                      <button type="button" className="flex h-10 w-10 items-center justify-center hover:bg-gray-100" onClick={() => setQuantity((value) => Math.min(100, value + 1))} aria-label="Increase quantity">
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="event-date" className="flex items-center gap-2 text-xs font-semibold">
                    <CalendarDays className="h-3.5 w-3.5" /> Event date
                  </Label>
                  <Input
                    id="event-date"
                    type="date"
                    value={eventDate}
                    onChange={(event) => setEventDate(event.target.value)}
                    className="mt-1 rounded-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setRush((current) => !current)}
                  className={cn(
                    "flex items-start gap-3 border p-4 text-left transition-colors",
                    rush ? "border-primary bg-primary/[0.04]" : "border-gray-300 bg-white hover:border-gray-500",
                  )}
                  aria-pressed={rush}
                >
                  <span className={cn("mt-0.5 flex h-5 w-5 items-center justify-center border", rush ? "border-primary bg-primary text-white" : "border-gray-300")}>
                    {rush && <Check className="h-3 w-3" />}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">Rush production</span>
                    <span className="mt-1 block text-xs text-gray-500">
                      {formatMWK(pricing.rushFeeMwk)} · move ahead of the queue
                    </span>
                  </span>
                </button>
              </div>

              {eventDate && (
                <div className={cn(
                  "flex items-start gap-3 border p-4 text-sm",
                  completion.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800",
                )}>
                  <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    {completion.ok
                      ? `Estimated completion by ${completion.date.toLocaleDateString()}.`
                      : `Standard production cannot finish before ${completion.date.toLocaleDateString()}. Add rush production or choose a later event date.`}
                  </p>
                </div>
              )}

              <div className="border border-black/[0.08] bg-white p-5">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">{effectiveQuantity} × {formatMWK(unitPricing.baseDiscounted)}</span>
                    <span>{formatMWK(unitPricing.baseDiscounted * effectiveQuantity)}</span>
                  </div>
                  {unitPricing.methodSurcharge > 0 && (
                    <div className="flex justify-between text-gray-600">
                      <span>{selectedMethod?.name || "Print method"} · {effectiveQuantity} × {formatMWK(unitPricing.methodSurcharge)}</span>
                      <span>{formatMWK(unitPricing.methodSurcharge * effectiveQuantity)}</span>
                    </div>
                  )}
                  {unitPricing.discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Group discount</span>
                      <span>−{formatMWK(unitPricing.base * effectiveQuantity - unitPricing.baseDiscounted * effectiveQuantity)}</span>
                    </div>
                  )}
                  {rush && (
                    <div className="flex justify-between text-gray-600">
                      <span>Rush production</span>
                      <span>{formatMWK(pricing.rushFeeMwk)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-black/[0.08] pt-3 font-display text-lg font-extrabold">
                    <span>Total</span>
                    <span>{formatMWK(lineTotal)}</span>
                  </div>
                  <p className="text-[11px] text-gray-500">Delivery is calculated at checkout. Production begins after payment is confirmed.</p>
                </div>

                <Button type="button" variant="hero" size="lg" className="mt-5 w-full" onClick={handleAdd}>
                  <ShoppingBag /> Add to Bag
                </Button>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button type="button" variant="outline" onClick={handleShare} disabled={sharing}>
                    {sharing ? <Loader2 className="animate-spin" /> : <Share2 />} Save & Share
                  </Button>
                  <Button type="button" variant="outline" asChild>
                    <a
                      href={`https://wa.me/265982972977?text=${encodeURIComponent(`Hi SB, I need help with the ${design.name} Print Studio design.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle /> Ask SB
                    </a>
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 text-sm text-gray-600 sm:grid-cols-2">
                <div className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /> Quality-checked before handover.</div>
                <div className="flex gap-2"><Clock className="h-4 w-4 shrink-0 text-primary" /> Standard production {pricing.productionDaysMin}–{pricing.productionDaysMax} working days.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrintDesignDetail;
