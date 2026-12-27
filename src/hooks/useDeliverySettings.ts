import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

interface DeliverySettings {
  freeDeliveryThreshold: number;
  deliveryFee: number;
  expressDeliveryFee: number;
}

const DEFAULT_SETTINGS: DeliverySettings = {
  freeDeliveryThreshold: 50000,
  deliveryFee: 5000,
  expressDeliveryFee: 8500,
};

let cachedSettings: DeliverySettings | null = null;
let inflightSettings: Promise<DeliverySettings> | null = null;

async function loadDeliverySettings(): Promise<DeliverySettings> {
  if (cachedSettings) return cachedSettings;
  if (inflightSettings) return inflightSettings;
  inflightSettings = (async () => {
    const { data, error } = await supabase
      .from("site_settings")
      .select("key, value")
      .in("key", ["free_delivery_threshold", "delivery_fee", "express_delivery_fee"]);
    if (error) throw error;
    const settingsMap: Record<string, string> = {};
    data?.forEach((s) => {
      settingsMap[s.key] = s.value;
    });
    const next: DeliverySettings = {
      freeDeliveryThreshold: Number(settingsMap.free_delivery_threshold) || DEFAULT_SETTINGS.freeDeliveryThreshold,
      deliveryFee: Number(settingsMap.delivery_fee) || DEFAULT_SETTINGS.deliveryFee,
      expressDeliveryFee: Number(settingsMap.express_delivery_fee) || DEFAULT_SETTINGS.expressDeliveryFee,
    };
    cachedSettings = next;
    return next;
  })().finally(() => {
    inflightSettings = null;
  });
  return inflightSettings;
}

export function useDeliverySettings(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const [settings, setSettings] = useState<DeliverySettings>(cachedSettings || DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(enabled && !cachedSettings);

  const fetchSettings = useCallback(async (force = false) => {
    if (!enabled && !force) {
      setLoading(false);
      return;
    }
    try {
      if (force) cachedSettings = null;
      setLoading(!cachedSettings);
      const next = await loadDeliverySettings();
      setSettings(next);
    } catch (err) {
      console.error("Settings fetch error:", err);
      setSettings(DEFAULT_SETTINGS);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  return {
    settings,
    loading,
    refresh: () => fetchSettings(true),
  };
}