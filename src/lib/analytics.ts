export type SbAnalyticsEvent =
  | "view_product"
  | "add_to_bag"
  | "begin_checkout"
  | "purchase"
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
const MAX_EVENTS = 500;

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

  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.debug("[sb-analytics]", detail);
  }
}
