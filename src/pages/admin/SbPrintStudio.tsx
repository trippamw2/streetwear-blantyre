import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { formatMWK } from "@/data/products";
import {
  DEFAULT_PRINT_PRICING,
  PRINT_MOMENTS,
  PRINT_PRODUCTION_STEPS,
  PRINT_REQUEST_STATUSES,
  PRINT_TSHIRT_COLOURS,
  PRINT_TSHIRT_SIZES,
  type PrintPricingConfig,
} from "@/data/sbPrintStudio";
import { PRINT_UPLOAD_ACCEPT, safePrintArtworkUrl, uploadPrintArtwork } from "@/lib/sbPrintUpload";
import { PrintDesignPreview } from "@/components/print-studio/PrintDesignPreview";
import {
  BarChart3,
  Check,
  ExternalLink,
  ImagePlus,
  Layers,
  Loader2,
  Package,
  Palette,
  Plus,
  RefreshCw,
  Ruler,
  Settings2,
  Shirt,
  Trash2,
  Truck,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const BRAND_ID = "11111111-1111-1111-1111-111111111111";
const db = supabase as any;

type Tab = "overview" | "designs" | "garments" | "methods" | "production" | "requests" | "pricing" | "blanks" | "partners";
type Row = Record<string, any>;

const TABS: { key: Tab; label: string; icon: typeof BarChart3 }[] = [
  { key: "overview", label: "Overview", icon: BarChart3 },
  { key: "designs", label: "Designs", icon: Palette },
  { key: "garments", label: "Garment Types", icon: Ruler },
  { key: "methods", label: "Print Methods", icon: Layers },
  { key: "production", label: "Production", icon: Shirt },
  { key: "requests", label: "Custom Requests", icon: Users },
  { key: "pricing", label: "Pricing", icon: Settings2 },
  { key: "blanks", label: "Blank Stock", icon: Package },
  { key: "partners", label: "Print Partners", icon: Truck },
];

const selectClass =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const PRICING_FIELDS: { key: keyof PrintPricingConfig; label: string; suffix?: string }[] = [
  { key: "singleBasePriceMwk", label: "Single tee retail price", suffix: "MWK" },
  { key: "blankTshirtCostMwk", label: "Blank tee cost", suffix: "MWK" },
  { key: "printingCostMwk", label: "Printing cost", suffix: "MWK" },
  { key: "designSetupFeeMwk", label: "Design setup fee", suffix: "MWK" },
  { key: "personalisationFeeMwk", label: "Personalisation fee", suffix: "MWK" },
  { key: "rushFeeMwk", label: "Rush production fee", suffix: "MWK" },
  { key: "deliveryFeeMwk", label: "Print delivery fee", suffix: "MWK" },
  { key: "customDesignFeeMwk", label: "Custom design review fee", suffix: "MWK" },
  { key: "artworkFeeMwk", label: "Customer artwork handling fee", suffix: "MWK" },
  { key: "groupDiscount5PlusPct", label: "Group discount at 5+", suffix: "%" },
  { key: "groupDiscount10PlusPct", label: "Group discount at 10+", suffix: "%" },
  { key: "groupDiscount20PlusPct", label: "Group discount at 20+", suffix: "%" },
  { key: "productionDaysMin", label: "Minimum production days", suffix: "days" },
  { key: "productionDaysMax", label: "Standard production days", suffix: "days" },
];

const emptyDesign = {
  moment_key: "birthday",
  name: "",
  slug: "",
  description: "",
  preview_style: "typographic",
  preview_bg: "#102C54",
  preview_accent: "#FFFFFF",
  preview_text: "",
  artwork_url: "",
  base_price_mwk: "",
  allows_personalisation: true,
  is_custom_request: false,
  is_active: true,
  sort_order: "0",
  fields_csv: "",
};

const emptyGarment = {
  type_key: "",
  name: "",
  description: "",
  price_adjustment_mwk: "0",
  sizes_csv: "XS, S, M, L, XL, XXL",
  colours_csv: "Black, White, Navy, Sand",
  is_active: true,
  sort_order: "0",
};

const emptyMethod = {
  method_key: "",
  name: "",
  description: "",
  price_adjustment_mwk: "0",
  production_days_extra: "0",
  cloth_types_csv: "100% Cotton",
  is_default: false,
  is_active: true,
  sort_order: "0",
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const numberValue = (value: string, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const dateLabel = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
};

const statusLabel = (status: string) =>
  status.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

const SbPrintStudio = () => {
  const [tab, setTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [designs, setDesigns] = useState<Row[]>([]);
  const [garments, setGarments] = useState<Row[]>([]);
  const [methods, setMethods] = useState<Row[]>([]);
  const [printOrders, setPrintOrders] = useState<Row[]>([]);
  const [printItems, setPrintItems] = useState<Row[]>([]);
  const [requests, setRequests] = useState<Row[]>([]);
  const [blanks, setBlanks] = useState<Row[]>([]);
  const [partners, setPartners] = useState<Row[]>([]);
  const [pricingRow, setPricingRow] = useState<Row | null>(null);
  const [pricing, setPricing] = useState<PrintPricingConfig>(DEFAULT_PRINT_PRICING);
  const [savingPricing, setSavingPricing] = useState(false);

  const [designDialogOpen, setDesignDialogOpen] = useState(false);
  const [editingDesign, setEditingDesign] = useState<Row | null>(null);
  const [designForm, setDesignForm] = useState(emptyDesign);
  const [savingDesign, setSavingDesign] = useState(false);
  const [uploadingDesignArtwork, setUploadingDesignArtwork] = useState(false);

  const [garmentDialogOpen, setGarmentDialogOpen] = useState(false);
  const [editingGarment, setEditingGarment] = useState<Row | null>(null);
  const [garmentForm, setGarmentForm] = useState(emptyGarment);
  const [savingGarment, setSavingGarment] = useState(false);

  const [blankForm, setBlankForm] = useState({ style: "Standard", colour: "Black", size: "M", quantity: "25" });
  const [savingBlank, setSavingBlank] = useState(false);

  const [methodDialogOpen, setMethodDialogOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<Row | null>(null);
  const [methodForm, setMethodForm] = useState(emptyMethod);
  const [savingMethod, setSavingMethod] = useState(false);

  const [partnerForm, setPartnerForm] = useState({ name: "", contact: "", notes: "" });
  const [savingPartner, setSavingPartner] = useState(false);

  const fetchAll = async (silent = false) => {
    if (!silent) setLoading(true);
    const [designRes, garmentRes, methodRes, orderRes, itemRes, requestRes, blankRes, partnerRes, pricingRes] = await Promise.all([
      db.from("sb_print_designs").select("*").eq("brand_id", BRAND_ID).order("moment_key").order("sort_order"),
      db.from("sb_print_garment_types").select("*").eq("brand_id", BRAND_ID).order("sort_order"),
      db.from("sb_print_methods").select("*").eq("brand_id", BRAND_ID).order("sort_order"),
      db.from("sb_print_orders").select("*").eq("brand_id", BRAND_ID).order("created_at", { ascending: false }).limit(200),
      db.from("sb_print_order_items").select("*").eq("brand_id", BRAND_ID).order("created_at", { ascending: false }).limit(500),
      db.from("sb_print_custom_requests").select("*").eq("brand_id", BRAND_ID).order("created_at", { ascending: false }).limit(200),
      db.from("sb_print_blank_inventory").select("*").eq("brand_id", BRAND_ID).order("style").order("colour").order("size"),
      db.from("sb_print_partners").select("*").eq("brand_id", BRAND_ID).order("name"),
      db.from("sb_print_pricing").select("*").eq("brand_id", BRAND_ID).maybeSingle(),
    ]);

    const failed = [designRes, garmentRes, methodRes, orderRes, itemRes, requestRes, blankRes, partnerRes, pricingRes].find((result) => result.error);
    if (failed?.error) {
      toast({ title: "Could not load Print Studio", description: failed.error.message, variant: "destructive" });
    }

    setDesigns(designRes.data || []);
    setGarments(garmentRes.data || []);
    setMethods(methodRes.data || []);
    setPrintOrders(orderRes.data || []);
    setPrintItems(itemRes.data || []);
    setRequests(requestRes.data || []);
    setBlanks(blankRes.data || []);
    setPartners(partnerRes.data || []);
    if (pricingRes.data) {
      setPricingRow(pricingRes.data);
      setPricing({
        singleBasePriceMwk: pricingRes.data.single_base_price_mwk,
        blankTshirtCostMwk: pricingRes.data.blank_tshirt_cost_mwk,
        printingCostMwk: pricingRes.data.printing_cost_mwk,
        designSetupFeeMwk: pricingRes.data.design_setup_fee_mwk,
        personalisationFeeMwk: pricingRes.data.personalisation_fee_mwk,
        rushFeeMwk: pricingRes.data.rush_fee_mwk,
        deliveryFeeMwk: pricingRes.data.delivery_fee_mwk,
        groupDiscount5PlusPct: pricingRes.data.group_discount_5plus_pct,
        groupDiscount10PlusPct: pricingRes.data.group_discount_10plus_pct,
        groupDiscount20PlusPct: pricingRes.data.group_discount_20plus_pct,
        customDesignFeeMwk: pricingRes.data.custom_design_fee_mwk,
        artworkFeeMwk: pricingRes.data.artwork_fee_mwk ?? 0,
        productionDaysMin: pricingRes.data.production_days_min,
        productionDaysMax: pricingRes.data.production_days_max,
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    void fetchAll();
  }, []);

  const itemsByOrder = useMemo(() => {
    const map = new Map<string, Row[]>();
    for (const item of printItems) {
      const list = map.get(item.print_order_id) || [];
      list.push(item);
      map.set(item.print_order_id, list);
    }
    return map;
  }, [printItems]);

  const metrics = useMemo(() => {
    const current = new Set(["payment_confirmed", "design_confirmed", "in_production", "quality_check"]);
    const momentCount = new Map<string, number>();
    for (const item of printItems) {
      momentCount.set(item.moment_key, (momentCount.get(item.moment_key) || 0) + (item.quantity || 0));
    }
    const topMoment = [...momentCount.entries()].sort((a, b) => b[1] - a[1])[0];
    const availableBlanks = blanks.reduce(
      (sum, blank) => sum + Math.max(0, (blank.quantity || 0) - (blank.reserved_quantity || 0)),
      0,
    );
    return {
      orders: printOrders.length,
      awaiting: printOrders.filter((order) => order.production_status === "awaiting_payment").length,
      inProduction: printOrders.filter((order) => current.has(order.production_status)).length,
      ready: printOrders.filter((order) => ["ready", "collected", "completed"].includes(order.production_status)).length,
      pieces: printItems.reduce((sum, item) => sum + (item.quantity || 0), 0),
      newRequests: requests.filter((request) => request.status === "new").length,
      openRequests: requests.filter((request) => !["completed", "declined"].includes(request.status)).length,
      availableBlanks,
      designs: designs.filter((design) => design.is_active).length,
      topMoment: topMoment ? `${PRINT_MOMENTS.find((moment) => moment.key === topMoment[0])?.label || topMoment[0]} · ${topMoment[1]} tees` : "No production yet",
    };
  }, [printOrders, printItems, requests, blanks, designs]);

  const openNewDesign = () => {
    setEditingDesign(null);
    setDesignForm(emptyDesign);
    setDesignDialogOpen(true);
  };

  const openEditDesign = (design: Row) => {
    setEditingDesign(design);
    setDesignForm({
      moment_key: design.moment_key || "birthday",
      name: design.name || "",
      slug: design.slug || "",
      description: design.description || "",
      preview_style: design.preview_style || "typographic",
      preview_bg: design.preview_bg || "#102C54",
      preview_accent: design.preview_accent || "#FFFFFF",
      preview_text: design.preview_text || "",
      artwork_url: design.artwork_url || "",
      base_price_mwk: design.base_price_mwk ? String(design.base_price_mwk) : "",
      allows_personalisation: design.allows_personalisation !== false,
      is_custom_request: Boolean(design.is_custom_request),
      is_active: design.is_active !== false,
      sort_order: String(design.sort_order || 0),
      fields_csv: Array.isArray(design.personalisation_fields)
        ? design.personalisation_fields.map((field: { key: string }) => field.key).join(", ")
        : "",
    });
    setDesignDialogOpen(true);
  };

  const saveDesign = async () => {
    if (!designForm.name.trim()) {
      toast({ title: "Name the design", variant: "destructive" });
      return;
    }
    setSavingDesign(true);
    try {
      const payload = {
        brand_id: BRAND_ID,
        moment_key: designForm.moment_key,
        name: designForm.name.trim(),
        slug: designForm.slug.trim() || slugify(designForm.name),
        description: designForm.description.trim() || null,
        preview_style: designForm.preview_style || "typographic",
        preview_bg: designForm.preview_bg || "#102C54",
        preview_accent: designForm.preview_accent || "#FFFFFF",
        preview_text: designForm.preview_text.trim() || null,
        artwork_url: designForm.artwork_url.trim() || null,
        base_price_mwk: designForm.base_price_mwk ? numberValue(designForm.base_price_mwk, 0) : null,
        allows_personalisation: designForm.allows_personalisation,
        personalisation_fields: designForm.fields_csv
          .split(",")
          .map((key) => key.trim())
          .filter(Boolean)
          .map((key) => ({ key })),
        is_custom_request: designForm.is_custom_request,
        is_active: designForm.is_active,
        sort_order: numberValue(designForm.sort_order, 0),
        updated_at: new Date().toISOString(),
      };
      if (editingDesign) {
        const { error } = await db.from("sb_print_designs").update(payload).eq("id", editingDesign.id);
        if (error) throw error;
      } else {
        const { error } = await db.from("sb_print_designs").insert(payload);
        if (error) throw error;
      }
      toast({ title: editingDesign ? "Design updated" : "Design added" });
      setDesignDialogOpen(false);
      await fetchAll(true);
    } catch (error) {
      toast({
        title: "Could not save design",
        description: error instanceof Error ? error.message : "Try again.",
        variant: "destructive",
      });
    } finally {
      setSavingDesign(false);
    }
  };

  const removeDesign = async (design: Row) => {
    if (!window.confirm(`Delete "${design.name}"? Existing orders keep their production record.`)) return;
    const { error } = await db.from("sb_print_designs").delete().eq("id", design.id);
    if (error) {
      toast({ title: "Could not delete", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Design removed" });
    await fetchAll(true);
  };

  const toggleDesign = async (design: Row) => {
    const { error } = await db
      .from("sb_print_designs")
      .update({ is_active: !design.is_active, updated_at: new Date().toISOString() })
      .eq("id", design.id);
    if (error) toast({ title: "Could not update", description: error.message, variant: "destructive" });
    else await fetchAll(true);
  };

  const handleDesignArtworkUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingDesignArtwork(true);
    try {
      const uploaded = await uploadPrintArtwork(file, "designs");
      setDesignForm((current) => ({ ...current, artwork_url: uploaded.url }));
      toast({ title: "Artwork uploaded", description: "Save the design to publish this artwork." });
    } catch (error) {
      toast({
        title: "Could not upload artwork",
        description: error instanceof Error ? error.message : "Try another image.",
        variant: "destructive",
      });
    } finally {
      setUploadingDesignArtwork(false);
    }
  };

  const openNewGarment = () => {
    setEditingGarment(null);
    setGarmentForm(emptyGarment);
    setGarmentDialogOpen(true);
  };

  const openEditGarment = (garment: Row) => {
    setEditingGarment(garment);
    setGarmentForm({
      type_key: garment.type_key || "",
      name: garment.name || "",
      description: garment.description || "",
      price_adjustment_mwk: String(garment.price_adjustment_mwk ?? 0),
      sizes_csv: Array.isArray(garment.sizes) ? garment.sizes.join(", ") : "",
      colours_csv: Array.isArray(garment.colours) ? garment.colours.join(", ") : "",
      is_active: garment.is_active !== false,
      sort_order: String(garment.sort_order ?? 0),
    });
    setGarmentDialogOpen(true);
  };

  const saveGarment = async () => {
    if (!garmentForm.name.trim()) {
      toast({ title: "Name the garment type", variant: "destructive" });
      return;
    }
    setSavingGarment(true);
    try {
      const payload = {
        brand_id: BRAND_ID,
        type_key: garmentForm.type_key.trim() || slugify(garmentForm.name),
        name: garmentForm.name.trim(),
        description: garmentForm.description.trim() || null,
        price_adjustment_mwk: numberValue(garmentForm.price_adjustment_mwk, 0),
        sizes: garmentForm.sizes_csv.split(",").map((value) => value.trim()).filter(Boolean),
        colours: garmentForm.colours_csv.split(",").map((value) => value.trim()).filter(Boolean),
        is_active: garmentForm.is_active,
        sort_order: numberValue(garmentForm.sort_order, 0),
        updated_at: new Date().toISOString(),
      };
      if (editingGarment) {
        const { error } = await db.from("sb_print_garment_types").update(payload).eq("id", editingGarment.id);
        if (error) throw error;
      } else {
        const { error } = await db.from("sb_print_garment_types").insert(payload);
        if (error) throw error;
      }
      toast({ title: editingGarment ? "Garment type updated" : "Garment type added" });
      setGarmentDialogOpen(false);
      await fetchAll(true);
    } catch (error) {
      toast({
        title: "Could not save garment type",
        description: error instanceof Error ? error.message : "Try again.",
        variant: "destructive",
      });
    } finally {
      setSavingGarment(false);
    }
  };

  const toggleGarment = async (garment: Row) => {
    const { error } = await db
      .from("sb_print_garment_types")
      .update({ is_active: !garment.is_active, updated_at: new Date().toISOString() })
      .eq("id", garment.id);
    if (error) toast({ title: "Could not update", description: error.message, variant: "destructive" });
    else await fetchAll(true);
  };

  const removeGarment = async (garment: Row) => {
    if (!window.confirm(`Delete "${garment.name}"? Existing orders keep their garment record.`)) return;
    const { error } = await db.from("sb_print_garment_types").delete().eq("id", garment.id);
    if (error) {
      toast({ title: "Could not delete", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Garment type removed" });
    await fetchAll(true);
  };

  const addBlankStock = async () => {
    if (!blankForm.style.trim() || !blankForm.colour.trim() || !blankForm.size.trim()) {
      toast({ title: "Choose a style, colour and size", variant: "destructive" });
      return;
    }
    setSavingBlank(true);
    const style = blankForm.style.trim();
    const colour = blankForm.colour.trim();
    const size = blankForm.size.trim();
    const added = Math.max(0, numberValue(blankForm.quantity, 0));
    const { data: existing, error: readError } = await db
      .from("sb_print_blank_inventory")
      .select("id, quantity")
      .eq("brand_id", BRAND_ID)
      .eq("style", style)
      .eq("colour", colour)
      .eq("size", size)
      .maybeSingle();
    if (readError) {
      setSavingBlank(false);
      toast({ title: "Could not read blank stock", description: readError.message, variant: "destructive" });
      return;
    }
    const { error } = existing
      ? await db
          .from("sb_print_blank_inventory")
          .update({
            quantity: Math.max(0, (existing.quantity ?? 0) + added),
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)
      : await db.from("sb_print_blank_inventory").insert({
          brand_id: BRAND_ID,
          style,
          colour,
          size,
          quantity: added,
          updated_at: new Date().toISOString(),
        });
    setSavingBlank(false);
    if (error) {
      toast({ title: "Could not add blank stock", description: error.message, variant: "destructive" });
      return;
    }
    toast({
      title: existing ? "Blank stock topped up" : "Blank stock added",
      description: `${added} × ${style} / ${colour} / ${size}`,
    });
    await fetchAll(true);
  };

  const openNewMethod = () => {
    setEditingMethod(null);
    setMethodForm(emptyMethod);
    setMethodDialogOpen(true);
  };

  const openEditMethod = (method: Row) => {
    setEditingMethod(method);
    setMethodForm({
      method_key: method.method_key || "",
      name: method.name || "",
      description: method.description || "",
      price_adjustment_mwk: String(method.price_adjustment_mwk ?? 0),
      production_days_extra: String(method.production_days_extra ?? 0),
      cloth_types_csv: Array.isArray(method.cloth_types) ? method.cloth_types.join(", ") : "",
      is_default: Boolean(method.is_default),
      is_active: method.is_active !== false,
      sort_order: String(method.sort_order ?? 0),
    });
    setMethodDialogOpen(true);
  };

  const saveMethod = async () => {
    if (!methodForm.name.trim()) {
      toast({ title: "Name the print method", variant: "destructive" });
      return;
    }
    setSavingMethod(true);
    try {
      const methodKey = methodForm.method_key.trim() || slugify(methodForm.name);
      if (methodForm.is_default) {
        let clearDefault = db
          .from("sb_print_methods")
          .update({ is_default: false, updated_at: new Date().toISOString() })
          .eq("brand_id", BRAND_ID);
        if (editingMethod) clearDefault = clearDefault.neq("id", editingMethod.id);
        const { error: clearError } = await clearDefault;
        if (clearError) throw clearError;
      }
      const payload = {
        brand_id: BRAND_ID,
        method_key: methodKey,
        name: methodForm.name.trim(),
        description: methodForm.description.trim() || null,
        price_adjustment_mwk: numberValue(methodForm.price_adjustment_mwk, 0),
        production_days_extra: numberValue(methodForm.production_days_extra, 0),
        cloth_types: methodForm.cloth_types_csv
          .split(",")
          .map((clothType) => clothType.trim())
          .filter(Boolean),
        is_default: methodForm.is_default,
        is_active: methodForm.is_active,
        sort_order: numberValue(methodForm.sort_order, 0),
        updated_at: new Date().toISOString(),
      };
      const { error } = editingMethod
        ? await db.from("sb_print_methods").update(payload).eq("id", editingMethod.id)
        : await db.from("sb_print_methods").insert(payload);
      if (error) throw error;
      toast({ title: editingMethod ? "Print method updated" : "Print method added" });
      setMethodDialogOpen(false);
      await fetchAll(true);
    } catch (error) {
      toast({
        title: "Could not save print method",
        description: error instanceof Error ? error.message : "Try again.",
        variant: "destructive",
      });
    } finally {
      setSavingMethod(false);
    }
  };

  const toggleMethod = async (method: Row) => {
    const { error } = await db
      .from("sb_print_methods")
      .update({ is_active: !method.is_active, updated_at: new Date().toISOString() })
      .eq("id", method.id);
    if (error) toast({ title: "Could not update", description: error.message, variant: "destructive" });
    else await fetchAll(true);
  };

  const removeMethod = async (method: Row) => {
    if (!window.confirm(`Delete "${method.name}"? Existing orders keep their print method record.`)) return;
    const { error } = await db.from("sb_print_methods").delete().eq("id", method.id);
    if (error) {
      toast({ title: "Could not delete", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Print method removed" });
    await fetchAll(true);
  };

  const savePricing = async () => {
    setSavingPricing(true);
    try {
      const payload = {
        brand_id: BRAND_ID,
        single_base_price_mwk: pricing.singleBasePriceMwk,
        blank_tshirt_cost_mwk: pricing.blankTshirtCostMwk,
        printing_cost_mwk: pricing.printingCostMwk,
        design_setup_fee_mwk: pricing.designSetupFeeMwk,
        personalisation_fee_mwk: pricing.personalisationFeeMwk,
        rush_fee_mwk: pricing.rushFeeMwk,
        delivery_fee_mwk: pricing.deliveryFeeMwk,
        group_discount_5plus_pct: pricing.groupDiscount5PlusPct,
        group_discount_10plus_pct: pricing.groupDiscount10PlusPct,
        group_discount_20plus_pct: pricing.groupDiscount20PlusPct,
        custom_design_fee_mwk: pricing.customDesignFeeMwk,
        artwork_fee_mwk: pricing.artworkFeeMwk,
        production_days_min: pricing.productionDaysMin,
        production_days_max: pricing.productionDaysMax,
        updated_at: new Date().toISOString(),
      };
      const { error } = pricingRow
        ? await db.from("sb_print_pricing").update(payload).eq("id", pricingRow.id)
        : await db.from("sb_print_pricing").insert(payload);
      if (error) throw error;
      toast({ title: "Pricing saved", description: "Storefront prices update on the next page load." });
      await fetchAll(true);
    } catch (error) {
      toast({
        title: "Could not save pricing",
        description: error instanceof Error ? error.message : "Try again.",
        variant: "destructive",
      });
    } finally {
      setSavingPricing(false);
    }
  };

  const updateProduction = async (order: Row, patch: Row) => {
    const { error } = await db
      .from("sb_print_orders")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", order.id);
    if (error) {
      toast({ title: "Could not update production", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Production updated" });
    await fetchAll(true);
  };

  const updateItemProof = async (item: Row, proof_status: string) => {
    const { error } = await db
      .from("sb_print_order_items")
      .update({ proof_status, updated_at: new Date().toISOString() })
      .eq("id", item.id);
    if (error) {
      toast({ title: "Could not update proof status", description: error.message, variant: "destructive" });
      return;
    }
    await fetchAll(true);
  };

  const updateRequest = async (request: Row, patch: Row) => {
    const { error } = await db
      .from("sb_print_custom_requests")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", request.id);
    if (error) {
      toast({ title: "Could not update request", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Request updated" });
    await fetchAll(true);
  };

  const savePartner = async () => {
    if (!partnerForm.name.trim()) {
      toast({ title: "Name the print partner", variant: "destructive" });
      return;
    }
    setSavingPartner(true);
    const { error } = await db.from("sb_print_partners").insert({
      brand_id: BRAND_ID,
      name: partnerForm.name.trim(),
      contact: partnerForm.contact.trim() || null,
      notes: partnerForm.notes.trim() || null,
      is_active: true,
    });
    setSavingPartner(false);
    if (error) {
      toast({ title: "Could not add partner", description: error.message, variant: "destructive" });
      return;
    }
    setPartnerForm({ name: "", contact: "", notes: "" });
    toast({ title: "Print partner added" });
    await fetchAll(true);
  };

  const removePartner = async (partner: Row) => {
    if (!window.confirm(`Remove ${partner.name}?`)) return;
    const { error } = await db.from("sb_print_partners").delete().eq("id", partner.id);
    if (error) toast({ title: "Could not remove", description: error.message, variant: "destructive" });
    else await fetchAll(true);
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-primary">SB Print Studio</p>
          <h1 className="font-display text-3xl font-bold tracking-tight">Personalisation studio</h1>
          <p className="mt-1 text-sm text-gray-500">Designs, garment types, print methods, pricing, production, custom requests, blank stock and print partners.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => fetchAll()}>
            <RefreshCw /> Refresh
          </Button>
          <Button asChild variant="hero">
            <Link to="/print-studio" target="_blank" rel="noopener noreferrer">
              View Storefront <ExternalLink />
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
              tab === item.key ? "bg-navy text-white" : "bg-white text-gray-600 hover:bg-gray-100",
            )}
          >
            <item.icon className="h-4 w-4" /> {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Print orders", metrics.orders, "All time"],
              ["Awaiting payment", metrics.awaiting, "Do not produce yet"],
              ["In production", metrics.inProduction, "Paid and active"],
              ["Ready / collected", metrics.ready, "Ready to hand over"],
              ["Tees in production", metrics.pieces, "Pieces across orders"],
              ["Open custom requests", metrics.openRequests, `${metrics.newRequests} new`],
              ["Active designs", metrics.designs, "Live on storefront"],
              ["Available blanks", metrics.availableBlanks, "Unreserved pieces"],
            ].map(([label, value, hint]) => (
              <div key={String(label)} className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">{label}</p>
                <p className="mt-2 font-display text-3xl font-bold">{value}</p>
                <p className="mt-1 text-xs text-gray-500">{hint}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <h2 className="font-display text-lg font-bold">Most requested moment</h2>
              <p className="mt-3 text-2xl font-semibold text-primary">{metrics.topMoment}</p>
              <p className="mt-2 text-xs text-gray-500">Based on quantities in Print Studio orders.</p>
              <div className="mt-5 space-y-2">
                {PRINT_MOMENTS.map((moment) => {
                  const qty = printItems
                    .filter((item) => item.moment_key === moment.key)
                    .reduce((sum, item) => sum + (item.quantity || 0), 0);
                  const max = Math.max(1, ...PRINT_MOMENTS.map((candidate) => printItems.filter((item) => item.moment_key === candidate.key).reduce((sum, item) => sum + (item.quantity || 0), 0)));
                  return (
                    <div key={moment.key}>
                      <div className="flex justify-between text-xs">
                        <span>{moment.label}</span>
                        <span className="font-semibold">{qty}</span>
                      </div>
                      <div className="mt-1 h-1.5 bg-gray-100">
                        <div className="h-full bg-primary" style={{ width: `${(qty / max) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <h2 className="font-display text-lg font-bold">Recent production</h2>
              <div className="mt-4 space-y-3">
                {printOrders.slice(0, 5).map((order) => (
                  <div key={order.id} className="flex items-start justify-between gap-3 border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                    <div>
                      <p className="text-sm font-semibold">{order.print_ref}</p>
                      <p className="text-xs text-gray-500">
                        {itemsByOrder.get(order.id)?.length || 0} line(s) · {dateLabel(order.estimated_completion_date)}
                      </p>
                    </div>
                    <span className="bg-gray-100 px-2 py-1 text-[10px] font-bold uppercase text-gray-600">{statusLabel(order.production_status)}</span>
                  </div>
                ))}
                {printOrders.length === 0 && <p className="text-sm text-gray-500">No Print Studio orders yet.</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "designs" && (
        <div className="rounded-xl border border-gray-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-4">
            <div>
              <h2 className="font-display text-lg font-bold">Design library</h2>
              <p className="text-xs text-gray-500">Admin-managed designs, personalisation fields, colours and visibility.</p>
            </div>
            <Button variant="hero" onClick={openNewDesign}><Plus /> Add Design</Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-gray-50 text-[10px] uppercase tracking-[0.14em] text-gray-500">
                <tr>
                  <th className="px-4 py-3">Design</th>
                  <th className="px-4 py-3">Moment</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Fields</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {designs.map((design) => (
                  <tr key={design.id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border border-gray-200 bg-[#f6f6f4]">
                          {design.artwork_url ? (
                            <img src={design.artwork_url} alt="" className="h-full w-full object-contain" loading="lazy" />
                          ) : (
                            <Palette className="h-5 w-5 text-gray-300" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold">{design.name}</p>
                          <p className="text-xs text-gray-500">/print-studio/design/{design.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 capitalize">{design.moment_key}</td>
                    <td className="px-4 py-3">{design.base_price_mwk ? formatMWK(design.base_price_mwk) : "Default"}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {Array.isArray(design.personalisation_fields) ? design.personalisation_fields.map((field: { key: string }) => field.key).join(", ") || "Moment defaults" : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleDesign(design)}
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[10px] font-bold uppercase",
                          design.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500",
                        )}
                      >
                        {design.is_active ? "Live" : "Hidden"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" asChild>
                          <a href={`/print-studio/design/${design.slug}`} target="_blank" rel="noopener noreferrer">Preview</a>
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => openEditDesign(design)}>Edit</Button>
                        <Button variant="ghost" size="sm" onClick={() => removeDesign(design)} aria-label={`Delete ${design.name}`}>
                          <Trash2 className="text-red-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "garments" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">
            <div>
              <h2 className="font-display text-lg font-bold">Garment types</h2>
              <p className="mt-1 max-w-2xl text-xs text-gray-500">
                These are the blanks customers choose from. Each type controls its own sizes, colours and price adjustment. Launch product is T-shirts; add hoodies, caps or totes when you are ready to produce them.
              </p>
            </div>
            <Button variant="hero" onClick={openNewGarment}><Plus /> Add Garment Type</Button>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {garments.map((garment) => (
              <div key={garment.id} className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{garment.name}</p>
                      <button
                        type="button"
                        onClick={() => toggleGarment(garment)}
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase",
                          garment.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500",
                        )}
                      >
                        {garment.is_active ? "Live" : "Hidden"}
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">{garment.description || "No description yet."}</p>
                    <p className="mt-1 text-[10px] uppercase tracking-wide text-gray-400">Key: {garment.type_key}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{garment.price_adjustment_mwk > 0 ? `+${formatMWK(garment.price_adjustment_mwk)}` : "Included"}</p>
                    <p className="text-[10px] uppercase tracking-wide text-gray-400">per tee</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(Array.isArray(garment.sizes) ? garment.sizes : []).map((size: string) => (
                    <span key={`size-${size}`} className="bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-600">{size}</span>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(Array.isArray(garment.colours) ? garment.colours : []).map((colour: string) => (
                    <span key={`colour-${colour}`} className="border border-gray-200 px-2 py-1 text-[10px] font-semibold text-gray-600">{colour}</span>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
                  <p className="text-[11px] text-gray-500">Sort order {garment.sort_order ?? 0}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEditGarment(garment)}>Edit</Button>
                    <Button variant="ghost" size="sm" onClick={() => removeGarment(garment)} aria-label={`Delete ${garment.name}`}>
                      <Trash2 className="text-red-600" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
            {garments.length === 0 && (
              <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 lg:col-span-2">
                No garment types yet. Add Standard and Oversized tees to open Print Studio.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "methods" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">
            <div>
              <h2 className="font-display text-lg font-bold">Print methods</h2>
              <p className="mt-1 max-w-2xl text-xs text-gray-500">
                Customers pick a cloth type first, then only methods that support it appear. Surcharges are per tee, before group discounts and rush fees.
              </p>
            </div>
            <Button variant="hero" onClick={openNewMethod}><Plus /> Add Method</Button>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {methods.map((method) => (
              <div key={method.id} className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{method.name}</p>
                      {method.is_default && (
                        <span className="bg-navy px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-white">Default</span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleMethod(method)}
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase",
                          method.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500",
                        )}
                      >
                        {method.is_active ? "Live" : "Hidden"}
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-gray-500">{method.description || "No description yet."}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{method.price_adjustment_mwk > 0 ? `+${formatMWK(method.price_adjustment_mwk)}` : "Included"}</p>
                    <p className="text-[10px] uppercase tracking-wide text-gray-400">per tee</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(Array.isArray(method.cloth_types) ? method.cloth_types : []).map((clothType: string) => (
                    <span key={clothType} className="bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-600">{clothType}</span>
                  ))}
                  {(!Array.isArray(method.cloth_types) || method.cloth_types.length === 0) && (
                    <span className="bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-600">All cloth types</span>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
                  <p className="text-[11px] text-gray-500">
                    {method.production_days_extra > 0 ? `+${method.production_days_extra} production day${method.production_days_extra === 1 ? "" : "s"}` : "Standard production time"}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEditMethod(method)}>Edit</Button>
                    <Button variant="ghost" size="sm" onClick={() => removeMethod(method)} aria-label={`Delete ${method.name}`}>
                      <Trash2 className="text-red-600" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
            {methods.length === 0 && (
              <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 lg:col-span-2">
                No print methods yet. Add Organic, DTF, DTG, Embroidery or Sublimation to start.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "production" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Production should only move past <strong>Awaiting payment</strong> once PayChangu confirms the order payment. Blank stock is reserved when the customer checks out.
          </div>
          <div className="rounded-xl border border-gray-200 bg-white overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-gray-50 text-[10px] uppercase tracking-[0.14em] text-gray-500">
                <tr>
                  <th className="px-4 py-3">Print ref</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Event / due</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Partner</th>
                  <th className="px-4 py-3">Production note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {printOrders.map((order) => {
                  const items = itemsByOrder.get(order.id) || [];
                  return (
                    <tr key={order.id} className="align-top">
                      <td className="px-4 py-4">
                        <p className="font-semibold">{order.print_ref}</p>
                        <p className="mt-1 text-xs text-gray-500">Order {String(order.order_id).slice(0, 8).toUpperCase()}</p>
                        {order.rush && <span className="mt-2 inline-flex bg-red-50 px-2 py-1 text-[10px] font-bold uppercase text-red-700">Rush</span>}
                      </td>
                      <td className="px-4 py-4">
                        <div className="space-y-1 text-xs">
                          {items.map((item) => (
                            <p key={item.id}>
                              {item.quantity} × {item.design_name} · {item.tshirt_colour} · {item.size}
                              <span className="block text-gray-500">
                                {item.garment_type_name || item.tshirt_style || "Standard"} · {item.cloth_type || "100% Cotton"} · {item.print_method_name || "Method TBC"}
                                {item.print_area ? ` · ${String(item.print_area).replace("-", " ")}` : ""}
                              </span>
                              {safePrintArtworkUrl(item.artwork_url) && (
                                <a
                                  href={safePrintArtworkUrl(item.artwork_url) ?? undefined}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                                >
                                  <ImagePlus className="h-3 w-3" /> Artwork{item.artwork_name ? ` · ${item.artwork_name}` : ""}
                                </a>
                              )}
                              <div className="mt-1.5">
                                <select
                                  className="h-7 w-full max-w-[180px] rounded-none border border-gray-200 bg-white px-2 text-[10px]"
                                  value={item.proof_status || (item.artwork_url ? "pending_review" : "not_required")}
                                  onChange={(event) => updateItemProof(item, event.target.value)}
                                >
                                  <option value="pending_review">Proof: pending review</option>
                                  <option value="approved">Proof: approved</option>
                                  <option value="changes_requested">Proof: changes requested</option>
                                  <option value="not_required">Proof: not required</option>
                                </select>
                              </div>
                            </p>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs">
                        <p>Event: {dateLabel(order.event_date)}</p>
                        <p className="text-gray-500">Due: {dateLabel(order.estimated_completion_date)}</p>
                      </td>
                      <td className="px-4 py-4">
                        <select
                          className={selectClass}
                          value={order.production_status}
                          onChange={(event) => updateProduction(order, { production_status: event.target.value })}
                        >
                          {PRINT_PRODUCTION_STEPS.map((step) => (
                            <option key={step.key} value={step.key}>{step.label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-4">
                        <select
                          className={selectClass}
                          value={order.assigned_partner || ""}
                          onChange={(event) => updateProduction(order, { assigned_partner: event.target.value || null })}
                        >
                          <option value="">Unassigned</option>
                          {partners.map((partner) => (
                            <option key={partner.id} value={partner.name}>{partner.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-4">
                        <Textarea
                          defaultValue={order.production_notes || ""}
                          rows={2}
                          className="min-w-[180px]"
                          onBlur={(event) => {
                            if (event.target.value !== (order.production_notes || "")) {
                              updateProduction(order, { production_notes: event.target.value || null });
                            }
                          }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {printOrders.length === 0 && <p className="p-8 text-center text-sm text-gray-500">No Print Studio orders yet.</p>}
          </div>
        </div>
      )}

      {tab === "requests" && (
        <div className="rounded-xl border border-gray-200 bg-white overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-gray-50 text-[10px] uppercase tracking-[0.14em] text-gray-500">
              <tr>
                <th className="px-4 py-3">Request</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Idea</th>
                <th className="px-4 py-3">Qty / deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Quote</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requests.map((request) => (
                <tr key={request.id} className="align-top">
                  <td className="px-4 py-4">
                    <p className="font-semibold">{request.request_ref}</p>
                    <p className="mt-1 text-xs text-gray-500">{new Date(request.created_at).toLocaleDateString()}</p>
                    {request.reference_image_url && (
                      <a href={request.reference_image_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                        Reference image <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </td>
                  <td className="px-4 py-4 text-xs">
                    <p className="font-semibold text-gray-900">{request.customer_name}</p>
                    <p className="mt-1">{request.customer_phone}</p>
                    {request.customer_email && <p className="text-gray-500">{request.customer_email}</p>}
                    <a href={`https://wa.me/${String(request.customer_phone).replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex text-xs font-semibold text-[#1faa53] hover:underline">WhatsApp</a>
                  </td>
                  <td className="px-4 py-4 text-xs max-w-[260px]">
                    <p className="font-semibold">{request.occasion}</p>
                    <p className="mt-1 text-gray-600">{request.desired_wording}</p>
                    <p className="mt-2 text-gray-500">{request.preferred_style || "Style TBC"} · {request.tshirt_colour || "Colour TBC"}</p>
                    <p className="mt-1 text-gray-500">{request.cloth_type || "Cloth TBC"} · {request.print_method_name || request.print_method_key || "Method TBC"}</p>
                    {request.notes && <p className="mt-1 text-gray-500">{request.notes}</p>}
                  </td>
                  <td className="px-4 py-4 text-xs">
                    <p>{request.quantity} pcs</p>
                    <p className="text-gray-500">{dateLabel(request.deadline_date)}</p>
                  </td>
                  <td className="px-4 py-4">
                    <select
                      className={selectClass}
                      value={request.status}
                      onChange={(event) => updateRequest(request, { status: event.target.value })}
                    >
                      {PRINT_REQUEST_STATUSES.map((status) => (
                        <option key={status} value={status}>{statusLabel(status)}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        defaultValue={request.quoted_price_mwk || ""}
                        placeholder="0"
                        className="w-28"
                        onBlur={(event) => {
                          const value = event.target.value ? numberValue(event.target.value, 0) : null;
                          if (value !== request.quoted_price_mwk) updateRequest(request, { quoted_price_mwk: value });
                        }}
                      />
                      <span className="text-xs text-gray-500">MWK</span>
                    </div>
                    <Textarea
                      defaultValue={request.admin_notes || ""}
                      rows={2}
                      className="mt-2 min-w-[180px]"
                      placeholder="Internal notes"
                      onBlur={(event) => {
                        if (event.target.value !== (request.admin_notes || "")) {
                          updateRequest(request, { admin_notes: event.target.value || null });
                        }
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {requests.length === 0 && <p className="p-8 text-center text-sm text-gray-500">No custom requests yet.</p>}
        </div>
      )}

      {tab === "pricing" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-display text-lg font-bold">Pricing rules</h2>
            <p className="mt-1 text-xs text-gray-500">These values drive the storefront, group discounts, rush fees and production dates. Nothing is hard-coded in the frontend.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {PRICING_FIELDS.map((field) => (
                <div key={field.key}>
                  <Label className="text-xs">{field.label}</Label>
                  <div className="relative mt-1">
                    <Input
                      type="number"
                      min={0}
                      value={pricing[field.key]}
                      onChange={(event) =>
                        setPricing((current) => ({
                          ...current,
                          [field.key]: numberValue(event.target.value, 0),
                        }))
                      }
                      className="pr-14"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase text-gray-400">{field.suffix}</span>
                  </div>
                </div>
              ))}
            </div>
            <Button className="mt-6" variant="hero" onClick={savePricing} disabled={savingPricing}>
              {savingPricing ? <Loader2 className="animate-spin" /> : <Check />} Save Pricing
            </Button>
          </div>

          <aside className="space-y-4">
            <div className="rounded-xl bg-navy p-5 text-white">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/60">Current single tee</p>
              <p className="mt-2 font-display text-3xl font-bold">{formatMWK(pricing.singleBasePriceMwk)}</p>
              <p className="mt-2 text-xs text-white/60">Group discounts: {pricing.groupDiscount5PlusPct}% / {pricing.groupDiscount10PlusPct}% / {pricing.groupDiscount20PlusPct}%</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600">
              <p className="font-semibold text-gray-900">Margin check</p>
              <p className="mt-2 text-xs">Materials + print: {formatMWK(pricing.blankTshirtCostMwk + pricing.printingCostMwk)}</p>
              <p className="mt-1 text-xs">Gross before fees: {formatMWK(pricing.singleBasePriceMwk - pricing.blankTshirtCostMwk - pricing.printingCostMwk)}</p>
            </div>
          </aside>
        </div>
      )}

      {tab === "blanks" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
            Blank stock is reserved automatically at checkout. <strong className="text-gray-900">{metrics.availableBlanks}</strong> pieces are currently available.
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="font-display text-lg font-bold">Add or top up blank stock</h2>
            <p className="mt-1 text-xs text-gray-500">Adds pieces to an existing style, colour and size, or creates a new stock row. Reserved pieces stay reserved.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <Label className="text-[10px] uppercase tracking-wide text-gray-500">Style</Label>
                <select className={selectClass} value={blankForm.style} onChange={(event) => setBlankForm({ ...blankForm, style: event.target.value })}>
                  {garments.map((garment) => (
                    <option key={garment.id} value={garment.name}>{garment.name}</option>
                  ))}
                  {garments.length === 0 && <option value="Standard">Standard</option>}
                </select>
              </div>
              <div>
                <Label className="text-[10px] uppercase tracking-wide text-gray-500">Colour</Label>
                <Input value={blankForm.colour} onChange={(event) => setBlankForm({ ...blankForm, colour: event.target.value })} placeholder="Black" />
              </div>
              <div>
                <Label className="text-[10px] uppercase tracking-wide text-gray-500">Size</Label>
                <Input value={blankForm.size} onChange={(event) => setBlankForm({ ...blankForm, size: event.target.value })} placeholder="M" />
              </div>
              <div>
                <Label className="text-[10px] uppercase tracking-wide text-gray-500">Total quantity</Label>
                <Input type="number" min={0} value={blankForm.quantity} onChange={(event) => setBlankForm({ ...blankForm, quantity: event.target.value })} />
              </div>
              <div className="flex items-end">
                <Button className="w-full" variant="hero" onClick={addBlankStock} disabled={savingBlank}>
                  {savingBlank ? <Loader2 className="animate-spin" /> : <Plus />} Save Stock
                </Button>
              </div>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {blanks.map((blank) => (
              <BlankStockCard key={blank.id} blank={blank} onSave={async (quantity) => {
                const { error } = await db
                  .from("sb_print_blank_inventory")
                  .update({ quantity, updated_at: new Date().toISOString() })
                  .eq("id", blank.id);
                if (error) toast({ title: "Could not update stock", description: error.message, variant: "destructive" });
                else {
                  toast({ title: "Blank stock updated" });
                  await fetchAll(true);
                }
              }} />
            ))}
          </div>
        </div>
      )}

      {tab === "partners" && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-3">
            {partners.map((partner) => (
              <div key={partner.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">
                <div>
                  <p className="font-semibold">{partner.name}</p>
                  <p className="mt-1 text-xs text-gray-500">{partner.contact || "No contact saved"}</p>
                  {partner.notes && <p className="mt-1 text-xs text-gray-500">{partner.notes}</p>}
                </div>
                <Button variant="ghost" size="sm" onClick={() => removePartner(partner)} aria-label={`Remove ${partner.name}`}>
                  <Trash2 className="text-red-600" />
                </Button>
              </div>
            ))}
            {partners.length === 0 && (
              <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">No print partners yet.</div>
            )}
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="font-display text-lg font-bold">Add print partner</h2>
            <div className="mt-4 space-y-3">
              <div>
                <Label className="text-xs">Name</Label>
                <Input value={partnerForm.name} onChange={(event) => setPartnerForm({ ...partnerForm, name: event.target.value })} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Contact</Label>
                <Input value={partnerForm.contact} onChange={(event) => setPartnerForm({ ...partnerForm, contact: event.target.value })} className="mt-1" placeholder="Phone, email or address" />
              </div>
              <div>
                <Label className="text-xs">Notes</Label>
                <Textarea value={partnerForm.notes} onChange={(event) => setPartnerForm({ ...partnerForm, notes: event.target.value })} rows={3} className="mt-1" />
              </div>
              <Button variant="hero" className="w-full" onClick={savePartner} disabled={savingPartner}>
                {savingPartner ? <Loader2 className="animate-spin" /> : <Plus />} Add Partner
              </Button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={methodDialogOpen} onOpenChange={setMethodDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingMethod ? "Edit print method" : "Add print method"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="text-xs">Method name</Label>
              <Input value={methodForm.name} onChange={(event) => setMethodForm({ ...methodForm, name: event.target.value })} placeholder="DTF, DTG, Embroidery..." />
            </div>
            <div>
              <Label className="text-xs">Method key</Label>
              <Input value={methodForm.method_key} onChange={(event) => setMethodForm({ ...methodForm, method_key: event.target.value })} placeholder="auto-from-name" />
              <p className="mt-1 text-[11px] text-gray-500">Stable key stored on orders. Avoid changing it after launch.</p>
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Description</Label>
              <Textarea value={methodForm.description} onChange={(event) => setMethodForm({ ...methodForm, description: event.target.value })} rows={2} placeholder="What the customer should know about this finish." />
            </div>
            <div>
              <Label className="text-xs">Surcharge per tee (MWK)</Label>
              <Input type="number" min={0} value={methodForm.price_adjustment_mwk} onChange={(event) => setMethodForm({ ...methodForm, price_adjustment_mwk: event.target.value })} />
            </div>
            <div>
              <Label className="text-xs">Extra production days</Label>
              <Input type="number" min={0} value={methodForm.production_days_extra} onChange={(event) => setMethodForm({ ...methodForm, production_days_extra: event.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Compatible cloth types</Label>
              <Input value={methodForm.cloth_types_csv} onChange={(event) => setMethodForm({ ...methodForm, cloth_types_csv: event.target.value })} placeholder="100% Cotton, Cotton Blend, Polyester" />
              <p className="mt-1 text-[11px] text-gray-500">Comma-separated. Customers only see this method when their cloth type matches.</p>
            </div>
            <div>
              <Label className="text-xs">Sort order</Label>
              <Input type="number" value={methodForm.sort_order} onChange={(event) => setMethodForm({ ...methodForm, sort_order: event.target.value })} />
            </div>
            <div className="flex flex-col justify-end gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={methodForm.is_default} onChange={(event) => setMethodForm({ ...methodForm, is_default: event.target.checked })} />
                Default method
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={methodForm.is_active} onChange={(event) => setMethodForm({ ...methodForm, is_active: event.target.checked })} />
                Live on storefront
              </label>
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setMethodDialogOpen(false)}>Cancel</Button>
            <Button variant="hero" onClick={saveMethod} disabled={savingMethod}>
              {savingMethod ? <Loader2 className="animate-spin" /> : <Check />} Save Method
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={garmentDialogOpen} onOpenChange={setGarmentDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingGarment ? "Edit garment type" : "Add garment type"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="text-xs">Name</Label>
              <Input value={garmentForm.name} onChange={(event) => setGarmentForm({ ...garmentForm, name: event.target.value })} placeholder="Standard, Oversized, Hoodie..." />
            </div>
            <div>
              <Label className="text-xs">Key</Label>
              <Input value={garmentForm.type_key} onChange={(event) => setGarmentForm({ ...garmentForm, type_key: event.target.value })} placeholder="auto-from-name" />
              <p className="mt-1 text-[11px] text-gray-500">Stable key stored on orders. Avoid changing it after launch.</p>
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Description</Label>
              <Textarea value={garmentForm.description} onChange={(event) => setGarmentForm({ ...garmentForm, description: event.target.value })} rows={2} placeholder="Fit, fabric and feel." />
            </div>
            <div>
              <Label className="text-xs">Price adjustment per tee (MWK)</Label>
              <Input type="number" min={0} value={garmentForm.price_adjustment_mwk} onChange={(event) => setGarmentForm({ ...garmentForm, price_adjustment_mwk: event.target.value })} />
            </div>
            <div>
              <Label className="text-xs">Sort order</Label>
              <Input type="number" value={garmentForm.sort_order} onChange={(event) => setGarmentForm({ ...garmentForm, sort_order: event.target.value })} />
            </div>
            <div>
              <Label className="text-xs">Sizes</Label>
              <Input value={garmentForm.sizes_csv} onChange={(event) => setGarmentForm({ ...garmentForm, sizes_csv: event.target.value })} placeholder="XS, S, M, L, XL, XXL" />
            </div>
            <div>
              <Label className="text-xs">Colours</Label>
              <Input value={garmentForm.colours_csv} onChange={(event) => setGarmentForm({ ...garmentForm, colours_csv: event.target.value })} placeholder="Black, White, Navy, Sand" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={garmentForm.is_active} onChange={(event) => setGarmentForm({ ...garmentForm, is_active: event.target.checked })} />
              Live on storefront
            </label>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setGarmentDialogOpen(false)}>Cancel</Button>
            <Button variant="hero" onClick={saveGarment} disabled={savingGarment}>
              {savingGarment ? <Loader2 className="animate-spin" /> : <Check />} Save Garment Type
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={designDialogOpen} onOpenChange={setDesignDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingDesign ? "Edit design" : "Add design"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="text-xs">Moment</Label>
              <select className={selectClass} value={designForm.moment_key} onChange={(event) => setDesignForm({ ...designForm, moment_key: event.target.value })}>
                {PRINT_MOMENTS.filter((moment) => moment.key !== "other").map((moment) => (
                  <option key={moment.key} value={moment.key}>{moment.label}</option>
                ))}
              </select>
            </div>
            <div>
              <Label className="text-xs">Design name</Label>
              <Input value={designForm.name} onChange={(event) => setDesignForm({ ...designForm, name: event.target.value })} />
            </div>
            <div>
              <Label className="text-xs">Slug</Label>
              <Input value={designForm.slug} onChange={(event) => setDesignForm({ ...designForm, slug: event.target.value })} placeholder="auto-from-name" />
            </div>
            <div>
              <Label className="text-xs">Base price (MWK)</Label>
              <Input type="number" value={designForm.base_price_mwk} onChange={(event) => setDesignForm({ ...designForm, base_price_mwk: event.target.value })} placeholder="Default pricing" />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Description</Label>
              <Textarea value={designForm.description} onChange={(event) => setDesignForm({ ...designForm, description: event.target.value })} rows={2} />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Design artwork</Label>
              <div className="mt-1 flex flex-wrap items-center gap-3 border border-gray-200 p-3">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border border-gray-200 bg-[#f6f6f4]">
                  {designForm.artwork_url ? (
                    <img src={designForm.artwork_url} alt="Design artwork" className="h-full w-full object-contain" />
                  ) : (
                    <Palette className="h-6 w-6 text-gray-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-gray-500">
                    Upload the actual print artwork. Customers see it on the tee preview instead of the typographic fallback.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 border border-gray-300 bg-white px-3 py-2 text-xs font-semibold hover:border-primary">
                      {uploadingDesignArtwork ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                      {uploadingDesignArtwork ? "Uploading..." : designForm.artwork_url ? "Replace artwork" : "Upload artwork"}
                      <input
                        type="file"
                        accept={PRINT_UPLOAD_ACCEPT}
                        className="sr-only"
                        disabled={uploadingDesignArtwork}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          void handleDesignArtworkUpload(file);
                        }}
                      />
                    </label>
                    {designForm.artwork_url && (
                      <Button variant="ghost" size="sm" onClick={() => setDesignForm({ ...designForm, artwork_url: "" })}>
                        <X /> Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Tee preview</Label>
              <div className="mt-2 max-w-[280px] border border-gray-200 bg-[#f6f6f4]">
                <PrintDesignPreview
                  name={designForm.name || "Design preview"}
                  previewBg={designForm.preview_bg}
                  previewAccent={designForm.preview_accent}
                  previewText={designForm.preview_text || designForm.name}
                  artworkUrl={designForm.artwork_url || null}
                  colour="Black"
                  printArea="front"
                />
              </div>
              <p className="mt-2 text-[11px] text-gray-500">This shows how the saved artwork/text will appear on the tee preview.</p>
            </div>
            <div>
              <Label className="text-xs">Preview background</Label>
              <div className="mt-1 flex gap-2">
                <input type="color" value={designForm.preview_bg} onChange={(event) => setDesignForm({ ...designForm, preview_bg: event.target.value })} className="h-10 w-12 border border-gray-200" />
                <Input value={designForm.preview_bg} onChange={(event) => setDesignForm({ ...designForm, preview_bg: event.target.value })} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Preview accent</Label>
              <div className="mt-1 flex gap-2">
                <input type="color" value={designForm.preview_accent} onChange={(event) => setDesignForm({ ...designForm, preview_accent: event.target.value })} className="h-10 w-12 border border-gray-200" />
                <Input value={designForm.preview_accent} onChange={(event) => setDesignForm({ ...designForm, preview_accent: event.target.value })} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Preview text</Label>
              <Input value={designForm.preview_text} onChange={(event) => setDesignForm({ ...designForm, preview_text: event.target.value })} placeholder="Design name" />
            </div>
            <div>
              <Label className="text-xs">Sort order</Label>
              <Input type="number" value={designForm.sort_order} onChange={(event) => setDesignForm({ ...designForm, sort_order: event.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Personalisation fields</Label>
              <Input value={designForm.fields_csv} onChange={(event) => setDesignForm({ ...designForm, fields_csv: event.target.value })} placeholder="name, age, date (blank = moment defaults)" />
              <p className="mt-1 text-xs text-gray-500">Comma-separated keys. These are the fields the customer fills before adding to bag.</p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={designForm.is_active} onChange={(event) => setDesignForm({ ...designForm, is_active: event.target.checked })} />
              Live on storefront
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={designForm.allows_personalisation} onChange={(event) => setDesignForm({ ...designForm, allows_personalisation: event.target.checked })} />
              Allows personalisation
            </label>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDesignDialogOpen(false)}>Cancel</Button>
            <Button variant="hero" onClick={saveDesign} disabled={savingDesign}>
              {savingDesign ? <Loader2 className="animate-spin" /> : <Check />} Save Design
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 text-xs text-gray-500 sm:grid-cols-3">
        <p><strong className="text-gray-900">Garment types:</strong> {garments.map((garment) => garment.name).join(", ") || "None yet"}</p>
        <p><strong className="text-gray-900">Colours:</strong> {PRINT_TSHIRT_COLOURS.join(", ")}</p>
        <p><strong className="text-gray-900">Sizes:</strong> {PRINT_TSHIRT_SIZES.join(", ")}</p>
      </div>
    </div>
  );
};

const BlankStockCard = ({
  blank,
  onSave,
}: {
  blank: Row;
  onSave: (quantity: number) => Promise<void>;
}) => {
  const [quantity, setQuantity] = useState(String(blank.quantity || 0));
  const [saving, setSaving] = useState(false);
  const available = Math.max(0, (blank.quantity || 0) - (blank.reserved_quantity || 0));

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{blank.style} · {blank.colour}</p>
          <p className="mt-1 text-xs text-gray-500">Size {blank.size}</p>
        </div>
        <span className={cn("px-2 py-1 text-[10px] font-bold uppercase", available <= 3 ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700")}>
          {available} available
        </span>
      </div>
      <div className="mt-4 flex items-end gap-2">
        <div className="flex-1">
          <Label className="text-[10px] uppercase tracking-wide text-gray-500">Total blanks</Label>
          <Input type="number" min={0} value={quantity} onChange={(event) => setQuantity(event.target.value)} className="mt-1" />
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            await onSave(numberValue(quantity, 0));
            setSaving(false);
          }}
        >
          {saving ? <Loader2 className="animate-spin" /> : "Save"}
        </Button>
      </div>
      <p className="mt-2 text-[11px] text-gray-500">Reserved: {blank.reserved_quantity || 0}</p>
    </div>
  );
};

export default SbPrintStudio;
