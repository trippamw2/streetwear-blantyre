import { supabase } from "@/integrations/supabase/client";

export type SbAnalyticsEvent =
  | "view_product"
  | "add_to_bag"
  | "begin_checkout"
  | "purchase"
  | "search"
  | "filter_shop"
  | "whatsapp_click"
  | "buy_again"
  | "print_design_start"
  | "print_design_save"
  | "print_design_share";

type AnalyticsPayload = Record<string, string | number | boolean | null | undefined>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const STORAGE_KEY = "sb_analytics_events_v1";
const SESSION_KEY = "sb_analytics_session_v1";
const MAX_EVENTS = 500;

function getSessionId() {
  if (typeof window === "undefined") return undefined;
  try {
    const existing = window.localStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const id = `sba_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return undefined;
  }
}

export function readSbAnalyticsEvents() {
  if (typeof window === "undefined") return [] as Array<{ event: SbAnalyticsEvent; ts: string } & AnalyticsPayload>;
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function trackSbEvent(event: SbAnalyticsEvent, payload: AnalyticsPayload = {}) {
  if (typeof window === "undefined") return;
  const detail = {
    event,
    brand: "sb" as const,
    ts: new Date().toISOString(),
    path: window.location.pathname,
    ...payload,
  };

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(detail);
  if (typeof window.gtag === "function") {
    window.gtag("event", event, payload);
  }
  window.dispatchEvent(new CustomEvent("sb:analytics", { detail }));
  try {
    const existing = readSbAnalyticsEvents();
    localStorage.setItem(STORAGE_KEY, JSON.stringify([detail, ...existing].slice(0, MAX_EVENTS)));
  } catch {
    // best-effort only
  }

  // Best-effort cross-device capture (real events only). Safe to fail if table/policy not deployed yet.
  try {
    const meta = { ...payload };
    delete (meta as any).product_id;
    delete (meta as any).order_id;
    void (supabase as any).from("sb_analytics_events").insert({
      brand_id: "11111111-1111-1111-1111-111111111111",
      event_name: event,
      page_path: window.location.pathname,
      session_id: getSessionId(),
      product_id: typeof payload.product_id === "string" ? payload.product_id : null,
      order_id: typeof payload.order_id === "string" ? payload.order_id : null,
      value_mwk: typeof payload.value === "number" ? payload.value : null,
      meta,
    }).then(() => undefined).catch(() => undefined);
  } catch {
    // best-effort only
  }

  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.debug("[sb-analytics]", detail);
  }
}
