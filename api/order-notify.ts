import { createClient } from "@supabase/supabase-js";
import {
  dispatchOrderNotification,
  loadSbOrderForNotification,
  type NotificationTrigger,
} from "./_lib/notifications.js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SB_BRAND_ID = "11111111-1111-1111-1111-111111111111";

const DEFAULT_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:3000",
  "https://streetwear-blantyre.vercel.app",
  "https://www.streetwear-blantyre.vercel.app",
  "https://wearsb.com",
  "https://www.wearsb.com",
];

export const config = { api: { bodyParser: { sizeLimit: "64kb" } } };

type Req = { method?: string; body?: any; headers?: Record<string, string | string[] | undefined> };
type Res = {
  status: (code: number) => Res;
  json: (data: unknown) => Res;
  setHeader: (name: string, value: string) => Res;
  end: () => Res;
};

const header = (req: Req, name: string) => {
  const value = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
};
const allowedOrigin = (origin: string) => {
  const configured = (process.env.ALLOWED_APP_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return [...DEFAULT_ORIGINS, ...configured].includes(origin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);
};
const allowedTriggers: Array<NotificationTrigger | "confirmation"> = ["confirmed", "dispatched", "delivered", "delayed", "confirmation"];

export default async function handler(req: Req, res: Res) {
  const origin = header(req, "origin");
  if (!origin || !allowedOrigin(origin)) return res.status(403).json({ error: "Origin not allowed" });
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Vary", "Origin");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !SUPABASE_ANON_KEY) return res.status(500).json({ error: "Server configuration error" });

  const body = req.body || {};
  const rawType = String(body.type || "confirmed");
  const type = (rawType === "confirmation" ? "confirmed" : rawType) as NotificationTrigger;
  const orderId = String(body.orderId || "");
  const phoneProof = String(body.phone || "");
  const delayReason = typeof body.delayReason === "string" ? body.delayReason : undefined;
  const newEta = typeof body.newEta === "string" ? body.newEta : undefined;
  const riderName = typeof body.riderName === "string" ? body.riderName : undefined;

  if (!orderId) return res.status(400).json({ error: "Missing order id" });
  if (!allowedTriggers.includes(rawType as any)) return res.status(400).json({ error: "Invalid notification type" });

  const service = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
  const { data: order, error } = await service
    .from("orders")
    .select("id, brand_id, customer_phone")
    .eq("id", orderId)
    .maybeSingle();
  if (error || !order) return res.status(404).json({ error: "Order not found" });
  if (order.brand_id !== SB_BRAND_ID) return res.status(403).json({ error: "Not allowed" });

  // Auth: admin/staff JWT OR customer proof (phone last 6 digits) for confirmation only.
  let authorized = false;
  const jwt = String(header(req, "authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (jwt) {
    const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    const { data: authData } = await anon.auth.getUser(jwt);
    const userId = authData?.user?.id;
    if (userId) {
      const { data: isAdmin } = await service.rpc("user_has_brand_permission", {
        p_user_id: userId,
        p_brand_id: SB_BRAND_ID,
        p_permission: "email.transactional",
      });
      authorized = isAdmin === true;
      if (!authorized) {
        const { data: role } = await service.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
        authorized = Boolean(role);
      }
    }
  }
  if (!authorized) {
    const orderPhone = String(order.customer_phone || "").replace(/[^0-9]/g, "");
    const proof = String(phoneProof || "").replace(/[^0-9]/g, "");
    authorized = rawType === "confirmation" && type === "confirmed" && proof.length >= 6 && orderPhone.endsWith(proof.slice(-6));
  }
  if (!authorized) return res.status(401).json({ error: "Authentication required" });

  const loaded = await loadSbOrderForNotification(service, orderId);
  if (!loaded) return res.status(404).json({ error: "Order not found" });
  const orderForNotify = {
    ...loaded,
    riderName: riderName ?? loaded.riderName,
    delayReason: delayReason ?? loaded.delayReason,
    newEta: newEta ?? loaded.newEta,
  };
  const result = await dispatchOrderNotification(orderForNotify, type, { service });

  const sms = result.results.find((r) => r.channel === "sms");
  const email = result.results.find((r) => r.channel === "email");
  return res.status(200).json({
    ok: result.ok,
    channel: email?.status === "sent" ? "whatsapp+sms+email" : "whatsapp+sms",
    customerEmailSent: email?.status === "sent",
    customerSmsSent: sms?.status === "sent",
    results: result.results,
    trackUrl: `https://streetwear-blantyre.vercel.app/orders/${orderId}`,
  });
}
