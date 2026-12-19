import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const BREVO_API_KEY = process.env.BREVO_API_KEY;
const BREVO_API_URL = "https://api.brevo.com/v3";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "";
const SB_BRAND_ID = "11111111-1111-1111-1111-111111111111";

const DEFAULT_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:3000",
  "https://streetwear-blantyre.vercel.app",
  "https://www.streetwear-blantyre.vercel.app",
  "https://wearsb.com",
  "https://www.wearsb.com",
];

const SENDER = { name: "Streetwear Blantyre", email: "orders@wearsb.com" };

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
const validEmail = (value: unknown): value is string =>
  typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const digits = (value: unknown) => String(value ?? "").replace(/[^0-9]/g, "");
const escapeHtml = (value: unknown) =>
  String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const money = (n: number) => `MWK ${Math.round(Number(n) || 0).toLocaleString()}`;
const orderRef = (id: string) => id.slice(0, 8).toUpperCase();

async function sendBrevo(payload: { to: string; toName: string; subject: string; htmlContent: string }) {
  if (!BREVO_API_KEY) return false;
  const response = await fetch(`${BREVO_API_URL}/smtp/email`, {
    method: "POST",
    headers: { "api-key": BREVO_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: SENDER,
      to: [{ email: payload.to, name: payload.toName || payload.to }],
      subject: payload.subject,
      htmlContent: payload.htmlContent,
    }),
  });
  return response.ok;
}

function wrap(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#f8fafc;font-family:Arial,sans-serif;color:#0f172a"><div style="max-width:640px;margin:0 auto;padding:24px"><div style="background:#0a0a0a;color:#fff;padding:20px 24px"><p style="margin:0;font-size:11px;letter-spacing:.18em;text-transform:uppercase;opacity:.75">Streetwear Blantyre by Onlinegy</p><h1 style="margin:8px 0 0;font-size:24px;line-height:1.1">${escapeHtml(title)}</h1></div><div style="background:#fff;padding:24px;border:1px solid #e5e7eb;border-top:0">${body}</div><p style="margin:16px 0 0;font-size:12px;color:#64748b">Need help? WhatsApp +265 884 565 963.</p></div></body></html>`;
}

function statusCopy(status: string) {
  const map: Record<string, [string, string]> = {
    confirmation: ["Order received", "We received your order. We'll confirm payment and keep you updated on WhatsApp and email."],
    confirmed: ["Order confirmed", "Your payment/order is confirmed. We're preparing it now."],
    processing: ["Order being prepared", "Your order is being prepared and will be dispatched soon."],
    dispatched: ["Order dispatched", "Your order is on the way. Keep your phone available for delivery."],
    delivered: ["Order delivered", "Your order has been delivered. If you need size/quality help, reply on WhatsApp."],
    cancelled: ["Order cancelled", "This order was cancelled. Reply on WhatsApp if you need help."],
  };
  return map[status] || ["Order update", `Your order status is now ${status}.`];
}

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
  const type = String(body.type || "confirmation");
  const orderId = String(body.orderId || "");
  const phoneProof = digits(body.phone);
  if (!orderId) return res.status(400).json({ error: "Missing order id" });

  const service = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
  const { data: order, error } = await service
    .from("orders")
    .select("id, brand_id, status, payment_status, total_mwk, customer_name, customer_phone, customer_email, customer_location")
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
    const orderPhone = digits(order.customer_phone);
    authorized = type === "confirmation" && phoneProof.length >= 6 && orderPhone.endsWith(phoneProof.slice(-6));
  }
  if (!authorized) return res.status(401).json({ error: "Authentication required" });

  const email = validEmail(order.customer_email) ? String(order.customer_email).trim() : "";
  const [title, message] = statusCopy(type);
  const ref = orderRef(order.id);
  const trackUrl = `https://streetwear-blantyre.vercel.app/orders/${order.id}`;
  const items = `<p style="margin:0 0 12px;color:#334155">${escapeHtml(message)}</p>
    <div style="background:#f8fafc;border:1px solid #e5e7eb;padding:14px;margin:16px 0">
      <p style="margin:0 0 6px"><strong>Order:</strong> #${escapeHtml(ref)}</p>
      <p style="margin:0 0 6px"><strong>Total:</strong> ${escapeHtml(money(Number(order.total_mwk)))}</p>
      <p style="margin:0 0 6px"><strong>Status:</strong> ${escapeHtml(String(order.status || "").toUpperCase())}</p>
      <p style="margin:0"><strong>Delivery area:</strong> ${escapeHtml(String(order.customer_location || "Malawi"))}</p>
    </div>
    <p style="margin:16px 0"><a href="${trackUrl}" style="display:inline-block;background:#0a0a0a;color:#fff;text-decoration:none;padding:12px 18px;font-weight:700">Track your order</a></p>
    <p style="margin:0;font-size:12px;color:#64748b">WhatsApp updates: <a href="https://wa.me/265884565963" style="color:#0a0a0a">+265 884 565 963</a></p>`;

  let customerEmailSent = false;
  if (email) {
    customerEmailSent = await sendBrevo({
      to: email,
      toName: String(order.customer_name || "Customer"),
      subject: `${title} • #${ref}`,
      htmlContent: wrap(title, items),
    });
  }

  let adminEmailSent = false;
  if (validEmail(ADMIN_EMAIL) && (type === "confirmation" || type === "confirmed")) {
    adminEmailSent = await sendBrevo({
      to: ADMIN_EMAIL,
      toName: "SB Admin",
      subject: `SB order ${type} • #${ref} • ${money(Number(order.total_mwk))}`,
      htmlContent: wrap(`Order ${type}`, `<p style="margin:0 0 8px"><strong>Customer:</strong> ${escapeHtml(order.customer_name)} (${escapeHtml(order.customer_phone)})</p>${items}`),
    });
  }

  return res.status(200).json({
    ok: true,
    customerEmailSent,
    adminEmailSent,
    channel: email ? "whatsapp+email" : "whatsapp",
    trackUrl,
  });
}
