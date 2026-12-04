import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SB_BRAND_ID } from "@/data/sbArchitecture";
import {
  DEFAULT_PRINT_PRICING,
  FALLBACK_PRINT_GARMENT_TYPES,
  FALLBACK_PRINT_METHODS,
  type PrintGarmentType,
  type PrintMethod,
  type PrintPricingConfig,
} from "@/data/sbPrintStudio";

export interface PrintDesign {
  id: string;
  momentKey: string;
  name: string;
  slug: string;
  description: string | null;
  previewStyle: string;
  previewBg: string;
  previewAccent: string;
  previewText: string | null;
  artworkUrl: string | null;
  basePriceMwk: number | null;
  allowsPersonalisation: boolean;
  personalisationFields: Array<{ key: string }>;
  isActive: boolean;
  sortOrder: number;
}

const mapPricing = (row: any): PrintPricingConfig => ({
  singleBasePriceMwk: row.single_base_price_mwk ?? DEFAULT_PRINT_PRICING.singleBasePriceMwk,
  blankTshirtCostMwk: row.blank_tshirt_cost_mwk ?? DEFAULT_PRINT_PRICING.blankTshirtCostMwk,
  printingCostMwk: row.printing_cost_mwk ?? DEFAULT_PRINT_PRICING.printingCostMwk,
  designSetupFeeMwk: row.design_setup_fee_mwk ?? DEFAULT_PRINT_PRICING.designSetupFeeMwk,
  personalisationFeeMwk: row.personalisation_fee_mwk ?? DEFAULT_PRINT_PRICING.personalisationFeeMwk,
  rushFeeMwk: row.rush_fee_mwk ?? DEFAULT_PRINT_PRICING.rushFeeMwk,
  deliveryFeeMwk: row.delivery_fee_mwk ?? DEFAULT_PRINT_PRICING.deliveryFeeMwk,
  groupDiscount5PlusPct: row.group_discount_5plus_pct ?? DEFAULT_PRINT_PRICING.groupDiscount5PlusPct,
  groupDiscount10PlusPct: row.group_discount_10plus_pct ?? DEFAULT_PRINT_PRICING.groupDiscount10PlusPct,
  groupDiscount20PlusPct: row.group_discount_20plus_pct ?? DEFAULT_PRINT_PRICING.groupDiscount20PlusPct,
  customDesignFeeMwk: row.custom_design_fee_mwk ?? DEFAULT_PRINT_PRICING.customDesignFeeMwk,
  artworkFeeMwk: row.artwork_fee_mwk ?? DEFAULT_PRINT_PRICING.artworkFeeMwk,
  productionDaysMin: row.production_days_min ?? DEFAULT_PRINT_PRICING.productionDaysMin,
  productionDaysMax: row.production_days_max ?? DEFAULT_PRINT_PRICING.productionDaysMax,
});

const mapDesign = (row: any): PrintDesign => ({
  id: row.id,
  momentKey: row.moment_key,
  name: row.name,
  slug: row.slug,
  description: row.description,
  previewStyle: row.preview_style || "typographic",
  previewBg: row.preview_bg || "#102C54",
  previewAccent: row.preview_accent || "#FFFFFF",
  previewText: row.preview_text,
  artworkUrl: row.artwork_url || null,
  basePriceMwk: row.base_price_mwk,
  allowsPersonalisation: row.allows_personalisation !== false,
  personalisationFields: Array.isArray(row.personalisation_fields) ? row.personalisation_fields : [],
  isActive: row.is_active !== false,
  sortOrder: row.sort_order || 0,
});

const mapPrintMethod = (row: any): PrintMethod => ({
  key: row.method_key,
  name: row.name,
  description: row.description || "",
  priceAdjustmentMwk: Math.max(0, row.price_adjustment_mwk ?? 0),
  productionDaysExtra: Math.max(0, row.production_days_extra ?? 0),
  clothTypes: Array.isArray(row.cloth_types) ? row.cloth_types : [],
  isDefault: Boolean(row.is_default),
  isActive: row.is_active !== false,
  sortOrder: row.sort_order ?? 0,
});

export function usePrintMethods() {
  const [methods, setMethods] = useState<PrintMethod[]>(FALLBACK_PRINT_METHODS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data } = await (supabase as any)
        .from("sb_print_methods")
        .select("*")
        .eq("brand_id", SB_BRAND_ID)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (mounted && Array.isArray(data) && data.length > 0) {
        setMethods(data.map(mapPrintMethod));
      }
      if (mounted) setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return { methods, loading };
}

const mapGarmentType = (row: any): PrintGarmentType => ({
  key: row.type_key,
  name: row.name,
  description: row.description || "",
  priceAdjustmentMwk: Math.max(0, row.price_adjustment_mwk ?? 0),
  sizes: Array.isArray(row.sizes) && row.sizes.length > 0 ? row.sizes : ["XS", "S", "M", "L", "XL", "XXL"],
  colours: Array.isArray(row.colours) && row.colours.length > 0 ? row.colours : ["Black", "White", "Navy", "Sand"],
  isActive: row.is_active !== false,
  sortOrder: row.sort_order ?? 0,
});

export function usePrintGarmentTypes() {
  const [garments, setGarments] = useState<PrintGarmentType[]>(FALLBACK_PRINT_GARMENT_TYPES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data } = await (supabase as any)
        .from("sb_print_garment_types")
        .select("*")
        .eq("brand_id", SB_BRAND_ID)
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (mounted && Array.isArray(data) && data.length > 0) {
        setGarments(data.map(mapGarmentType));
      }
      if (mounted) setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return { garments, loading };
}

export function usePrintPricing() {
  const [pricing, setPricing] = useState<PrintPricingConfig>(DEFAULT_PRINT_PRICING);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data } = await (supabase as any)
        .from("sb_print_pricing")
        .select("*")
        .eq("brand_id", SB_BRAND_ID)
        .maybeSingle();
      if (mounted && data) setPricing(mapPricing(data));
      if (mounted) setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return { pricing, loading };
}

export function usePrintDesigns(momentKey?: string) {
  const [designs, setDesigns] = useState<PrintDesign[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    let query = (supabase as any)
      .from("sb_print_designs")
      .select("*")
      .eq("brand_id", SB_BRAND_ID)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (momentKey) query = query.eq("moment_key", momentKey);
    const { data } = await query;
    setDesigns((data || []).map(mapDesign));
    setLoading(false);
  }, [momentKey]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { designs, loading, refresh };
}

export function usePrintDesign(slug?: string) {
  const [design, setDesign] = useState<PrintDesign | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) { setLoading(false); return; }
    let mounted = true;
    (async () => {
      const { data } = await (supabase as any)
        .from("sb_print_designs")
        .select("*")
        .eq("brand_id", SB_BRAND_ID)
        .eq("slug", slug)
        .maybeSingle();
      if (mounted) setDesign(data ? mapDesign(data) : null);
      if (mounted) setLoading(false);
    })();
    return () => { mounted = false; };
  }, [slug]);

  return { design, loading };
}
