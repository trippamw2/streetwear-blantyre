import { createClient } from "@supabase/supabase-js";

export type NotificationChannel = "sms" | "email";
export type NotificationTrigger = "confirmed" | "dispatched" | "delivered" | "delayed";
export type DeliveryStatus = "sent" | "failed";

export interface OrderItem {
  name: string;
  quantity: number;
  price: number;
  size?: string | null;
  color?: string | null;
}

export interface OrderLike {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  deliveryArea?: string | null;
  totalMwk: number;
  amountPaidMwk?: number | null;
  codBalanceMwk?: number | null;
  items: OrderItem[];
  riderName?: string | null;
  delayReason?: string | null;
  newEta?: string | null;
}

export interface NotificationResult {
  channel: NotificationChannel;
  status: "sent" | "failed" | "skipped";
  recipient?: string;
  providerMessageId?: string | null;
  providerCost?: number | null;
  error?: string;
  skippedReason?: string;
}

const getConfig = () => ({
  telcomwApiUrl: process.env.TELCOMW_API_URL || "https://telcomw.com",
  telcomwSenderId: (process.env.TELCOMW_SENDER_ID || "WEARSB").slice(0, 11),
  telcomwApiKey: process.env.TELCOMW_API_KEY || "",
  telcomwPassword: process.env.TELCOMW_PASSWORD || "",
  brevoApiUrl: process.env.BREVO_API_URL || "https://api.brevo.com/v3/smtp/email",
  brevoApiKey: process.env.BREVO_API_KEY || "",
  brevoSenderName: process.env.BREVO_SENDER_NAME || "SB (Streetwear Blantyre)",
  brevoSenderEmail: process.env.BREVO_SENDER_EMAIL || "orders@wearsb.com",
  brevoReplyToEmail: process.env.BREVO_REPLY_TO_EMAIL || "support@wearsb.com",
  storeUrl: !process.env.STORE_URL || process.env.STORE_URL.includes("wearsb.com")
    ? "https://streetwear-blantyre.vercel.app"
    : process.env.STORE_URL.replace(/\/+$/, ""),
  supportPhone: process.env.SUPPORT_PHONE || "265884565963",
  supportPhoneDisplay: process.env.SUPPORT_PHONE_DISPLAY || "0884565963",
  whatsappLink: process.env.WHATSAPP_LINK || `https://wa.me/${process.env.SUPPORT_PHONE || "265884565963"}`,
});

const SB_BRAND_ID = "11111111-1111-1111-1111-111111111111";

export function normalizeMalawiPhone(input: string): string | null {
  const raw = String(input || "").trim();
  if (!raw) return null;
  let digits = raw.replace(/[\s\-+()]/g, "");
  if (!/^\d+$/.test(digits)) return null;

  // Already international Malawi.
  if (/^265\d{9}$/.test(digits)) return digits;

  // Local formats: 099..., 088..., 031... (10 digits starting 0)
  if (/^0\d{9}$/.test(digits)) {
    digits = `265${digits.slice(1)}`;
  } else if (/^\d{9}$/.test(digits) && /^[893]\d{8}$/.test(digits)) {
    // Missing leading zero, e.g. 991234567
    digits = `265${digits}`;
  }

  return /^265\d{9}$/.test(digits) ? digits : null;
}

export function buildSmsMessage(order: OrderLike, trigger: NotificationTrigger): string {
  const cfg = getConfig();
  const n = order.orderNumber;
  const rider = order.riderName?.trim() || "our courier";
  const reason = order.delayReason?.trim() || "unexpected issue";
  const eta = order.newEta?.trim() || "soon";
  const messages: Record<NotificationTrigger, string> = {
    confirmed: `SB: Order #${n} confirmed! We're packing your gear now. Track at streetwear-blantyre.vercel.app or WhatsApp ${cfg.supportPhoneDisplay}.`,
    dispatched: `SB: Order #${n} is out for delivery with ${rider}. Keep your phone nearby! Help: ${cfg.supportPhoneDisplay}.`,
    delivered: `SB: Order #${n} delivered. Thanks for repping Streetwear Blantyre! Track: streetwear-blantyre.vercel.app`,
    delayed: `SB Update on Order #${n}: Delivery delayed (${reason}). New ETA: ${eta}. Help: ${cfg.supportPhoneDisplay}.`,
  };
  return messages[trigger];
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function money(n: number): string {
  return `MWK ${Math.round(Number(n) || 0).toLocaleString()}`;
}

export function buildEmailSubject(order: OrderLike, trigger: Exclude<NotificationTrigger, "delayed">): string {
  const map = {
    confirmed: `SB: Order #${order.orderNumber} Confirmed`,
    dispatched: `SB: Order #${order.orderNumber} Out for Delivery`,
    delivered: `SB: Order #${order.orderNumber} Delivered`,
  } as const;
  return map[trigger];
}

export function buildEmailHtml(order: OrderLike, trigger: Exclude<NotificationTrigger, "delayed">): string {
  const headlines = {
    confirmed: ["Order confirmed", "We got your order and we're packing your gear now."],
    dispatched: ["Out for delivery", "Your order is on the way. Keep your phone nearby."],
    delivered: ["Delivered", "Your order has been delivered. Thanks for repping Streetwear Blantyre."],
  } as const;
  const [title, intro] = headlines[trigger];
  const cfg = getConfig();
  const waText = encodeURIComponent(`Hi SB, I need help with order #${order.orderNumber}.`);
  const wa = `${cfg.whatsappLink}?text=${waText}`;
  const trackUrl = `${cfg.storeUrl}/orders/${order.id}`;
  const itemsHtml = order.items.map((item) => {
    const meta = [item.size ? `Size: ${escapeHtml(item.size)}` : null, item.color ? `Color: ${escapeHtml(item.color)}` : null]
      .filter(Boolean).join(" · ");
    return `<tr>
      <td style="padding:10px 0;border-bottom:1px solid #e5e7eb">
        <div style="font-weight:700;color:#0a0a0a">${escapeHtml(item.name)}</div>
        <div style="font-size:12px;color:#6b7280">${meta || "Streetwear piece"} · Qty ${Number(item.quantity) || 0}</div>
      </td>
      <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:700;color:#0a0a0a">${escapeHtml(money(Number(item.price) * Number(item.quantity || 0)))}</td>
    </tr>`;
  }).join("");

  const paid = order.amountPaidMwk != null ? money(order.amountPaidMwk) : null;
  const cod = order.codBalanceMwk != null ? money(order.codBalanceMwk) : null;
  const paymentLine = cod && Number(order.codBalanceMwk) > 0
    ? `<p style="margin:0 0 6px"><strong>Paid:</strong> ${escapeHtml(paid || money(0))}</p><p style="margin:0"><strong>Balance on delivery:</strong> ${escapeHtml(cod)}</p>`
    : `<p style="margin:0"><strong>Total:</strong> ${escapeHtml(money(order.totalMwk))}${paid ? ` <span style="color:#6b7280">(paid ${escapeHtml(paid)})</span>` : ""}</p>`;

  return `<!doctype html><html><body style="margin:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#0a0a0a">
  <div style="max-width:680px;margin:0 auto;padding:24px 16px">
    <div style="background:#0a0a0a;color:#fff;padding:24px">
      <p style="margin:0;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#d4d4d4">SB | Streetwear Blantyre</p>
      <h1 style="margin:10px 0 0;font-size:28px;line-height:1.1;text-transform:uppercase">${escapeHtml(title)}</h1>
      <p style="margin:10px 0 0;color:#d4d4d4;font-size:14px">Order #${escapeHtml(order.orderNumber)}</p>
    </div>
    <div style="background:#fff;border:1px solid #e5e7eb;border-top:0;padding:24px">
      <p style="margin:0 0 18px;font-size:15px;line-height:1.6">Hi ${escapeHtml(order.customerName || "there")}, ${escapeHtml(intro)}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
        <thead><tr>
          <th align="left" style="padding:0 0 8px;border-bottom:2px solid #0a0a0a;font-size:11px;letter-spacing:.12em;text-transform:uppercase">Item</th>
          <th align="right" style="padding:0 0 8px;border-bottom:2px solid #0a0a0a;font-size:11px;letter-spacing:.12em;text-transform:uppercase">Amount</th>
        </tr></thead>
        <tbody>${itemsHtml || `<tr><td colspan="2" style="padding:10px 0;color:#6b7280">Order items</td></tr>`}</tbody>
      </table>
      <div style="margin-top:18px;padding:16px;background:#fafafa;border:1px solid #e5e7eb">
        ${paymentLine}
        <p style="margin:10px 0 0"><strong>Delivery area:</strong> ${escapeHtml(order.deliveryArea || "Blantyre / Malawi")}</p>
      </div>
      <div style="margin-top:22px">
        <a href="${trackUrl}" style="display:inline-block;background:#0a0a0a;color:#fff;text-decoration:none;padding:14px 20px;font-weight:700;font-size:13px;letter-spacing:.04em">Track your order</a>
        <a href="${wa}" style="display:inline-block;margin-left:10px;background:#fff;color:#0a0a0a;text-decoration:none;padding:13px 20px;font-weight:700;font-size:13px;border:1px solid #0a0a0a">WhatsApp support</a>
      </div>
      <p style="margin:22px 0 0;font-size:12px;color:#6b7280;line-height:1.6">
        Store: <a href="${cfg.storeUrl}" style="color:#0a0a0a">${escapeHtml(cfg.storeUrl.replace(/^https?:\/\//, ""))}</a><br/>
        Support: ${escapeHtml(cfg.supportPhoneDisplay)} (WhatsApp/call)
      </p>
    </div>
    <p style="margin:14px 0 0;font-size:11px;color:#737373;text-align:center">SB (Streetwear Blantyre) · Blantyre, Malawi</p>
  </div></body></html>`;
}

function getServiceClient(): any {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) throw new Error("Supabase service configuration is missing");
  return createClient(url, key, { auth: { persistSession: false } });
}

async function wasAlreadySent(service: any, orderId: string, channel: NotificationChannel, trigger: NotificationTrigger) {
  const { data }: any = await service
    .from("notification_logs")
    .select("id")
    .eq("order_id", orderId)
    .eq("channel", channel)
    .eq("status_trigger", trigger)
    .eq("delivery_status", "sent")
    .maybeSingle();
  return Boolean(data?.id);
}

async function logNotification(service: any, row: {
  order_id: string; channel: NotificationChannel; status_trigger: NotificationTrigger; recipient: string;
  provider_message_id?: string | null; provider_cost?: number | null; delivery_status: DeliveryStatus; error_message?: string | null;
}) {
  await service.from("notification_logs").insert(row);
}

export async function sendTelcoSMS(order: OrderLike, trigger: NotificationTrigger): Promise<NotificationResult> {
  const phone = normalizeMalawiPhone(order.customerPhone);
  if (!phone) {
    return { channel: "sms", status: "failed", error: "Invalid Malawi phone number" };
  }
  const message = buildSmsMessage(order, trigger);
  if (message.length > 160) {
    return { channel: "sms", status: "failed", recipient: phone, error: `SMS exceeds 160 chars (${message.length})` };
  }
  const cfg = getConfig();
  if (!cfg.telcomwApiKey || !cfg.telcomwPassword) {
    return { channel: "sms", status: "failed", recipient: phone, error: "TelcoMW credentials not configured" };
  }

  const response = await fetch(cfg.telcomwApiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      from: cfg.telcomwSenderId,
      api_key: cfg.telcomwApiKey,
      password: cfg.telcomwPassword,
    },
    body: JSON.stringify([{ message, phone }]),
  });

  const json: any = await response.json().catch(() => ({}));
  const feedback = Array.isArray(json?.feedback) ? json.feedback[0] : null;
  const ok = response.ok && String(json?.code) === "200" && String(json?.type || "").toLowerCase() === "success";
  if (!ok) {
    return { channel: "sms", status: "failed", recipient: phone, error: json?.msg || json?.message || `TelcoMW error (${response.status})` };
  }
  return {
    channel: "sms",
    status: "sent",
    recipient: phone,
    providerMessageId: feedback?.id ? String(feedback.id) : null,
    providerCost: feedback?.cost != null ? Number(feedback.cost) : null,
  };
}

export async function sendBrevoEmail(order: OrderLike, trigger: Exclude<NotificationTrigger, "delayed">): Promise<NotificationResult> {
  const email = String(order.customerEmail || "").trim().toLowerCase();
  if (!email) return { channel: "email", status: "skipped", skippedReason: "No customer email" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { channel: "email", status: "failed", recipient: email, error: "Invalid email address" };
  }
  const cfg = getConfig();
  if (!cfg.brevoApiKey) return { channel: "email", status: "failed", recipient: email, error: "Brevo API key not configured" };

  const response = await fetch(cfg.brevoApiUrl, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": cfg.brevoApiKey,
    },
    body: JSON.stringify({
      sender: { name: cfg.brevoSenderName, email: cfg.brevoSenderEmail },
      replyTo: { name: "SB Support", email: cfg.brevoReplyToEmail },
      to: [{ email, name: order.customerName || email }],
      subject: buildEmailSubject(order, trigger),
      htmlContent: buildEmailHtml(order, trigger),
    }),
  });
  const json: any = await response.json().catch(() => ({}));
  if (!response.ok) {
    return { channel: "email", status: "failed", recipient: email, error: json?.message || `Brevo error (${response.status})` };
  }
  return { channel: "email", status: "sent", recipient: email, providerMessageId: json?.messageId ? String(json.messageId) : null };
}

export async function loadSbOrderForNotification(service: any, orderId: string): Promise<OrderLike | null> {
  const { data: order, error }: any = await service
    .from("orders")
    .select("id, brand_id, status, payment_status, total_mwk, customer_name, customer_phone, customer_email, customer_location")
    .eq("id", orderId)
    .maybeSingle();
  if (error || !order) return null;
  if (order.brand_id !== SB_BRAND_ID) return null;

  const { data: items } = await service
    .from("order_items")
    .select("product_name, quantity, unit_price_mwk")
    .eq("order_id", orderId);

  return {
    id: order.id,
    orderNumber: String(order.id).slice(0, 8).toUpperCase(),
    customerName: order.customer_name || "Customer",
    customerPhone: order.customer_phone || "",
    customerEmail: order.customer_email,
    deliveryArea: order.customer_location,
    totalMwk: Number(order.total_mwk || 0),
    amountPaidMwk: order.payment_status === "paid" ? Number(order.total_mwk || 0) : null,
    codBalanceMwk: order.payment_status === "paid" ? 0 : Number(order.total_mwk || 0),
    items: (items || []).map((it: any) => ({
      name: String(it.product_name || "Item"),
      quantity: Number(it.quantity || 0),
      price: Number(it.unit_price_mwk || 0),
    })),
  };
}

export async function dispatchOrderNotification(
  order: OrderLike,
  newStatus: NotificationTrigger,
  opts?: { service?: any; sendSms?: boolean; sendEmail?: boolean }
): Promise<{ ok: boolean; results: NotificationResult[] }> {
  const service = opts?.service || getServiceClient();
  const results: NotificationResult[] = [];

  const tasks: Array<Promise<void>> = [];

  const shouldSms = opts?.sendSms !== false;
  const shouldEmail = opts?.sendEmail !== false && newStatus !== "delayed";

  if (shouldSms) {
    tasks.push((async () => {
      if (await wasAlreadySent(service, order.id, "sms", newStatus)) {
        results.push({ channel: "sms", status: "skipped", skippedReason: "Already sent (idempotent)" });
        return;
      }
      try {
        const r = await sendTelcoSMS(order, newStatus);
        results.push(r);
        await logNotification(service, {
          order_id: order.id,
          channel: "sms",
          status_trigger: newStatus,
          recipient: r.recipient || normalizeMalawiPhone(order.customerPhone) || String(order.customerPhone || ""),
          provider_message_id: r.providerMessageId || null,
          provider_cost: r.providerCost ?? null,
          delivery_status: r.status === "sent" ? "sent" : "failed",
          error_message: r.status === "sent" ? null : (r.error || r.skippedReason || "Unknown error"),
        });
      } catch (e: any) {
        const msg = e?.message || "SMS send failed";
        results.push({ channel: "sms", status: "failed", error: msg });
        await logNotification(service, { order_id: order.id, channel: "sms", status_trigger: newStatus, recipient: String(order.customerPhone || ""), delivery_status: "failed", error_message: msg });
      }
    })());
  }

  if (shouldEmail) {
    tasks.push((async () => {
      const email = String(order.customerEmail || "").trim().toLowerCase();
      if (!email) {
        results.push({ channel: "email", status: "skipped", skippedReason: "No customer email" });
        return;
      }
      if (await wasAlreadySent(service, order.id, "email", newStatus)) {
        results.push({ channel: "email", status: "skipped", skippedReason: "Already sent (idempotent)" });
        return;
      }
      try {
        const r = await sendBrevoEmail(order, newStatus as Exclude<NotificationTrigger, "delayed">);
        results.push(r);
        if (r.status !== "skipped") {
          await logNotification(service, {
            order_id: order.id,
            channel: "email",
            status_trigger: newStatus,
            recipient: r.recipient || email,
            provider_message_id: r.providerMessageId || null,
            provider_cost: null,
            delivery_status: r.status === "sent" ? "sent" : "failed",
            error_message: r.status === "sent" ? null : (r.error || "Unknown error"),
          });
        }
      } catch (e: any) {
        const msg = e?.message || "Email send failed";
        results.push({ channel: "email", status: "failed", error: msg });
        await logNotification(service, { order_id: order.id, channel: "email", status_trigger: newStatus, recipient: email, delivery_status: "failed", error_message: msg });
      }
    })());
  }

  await Promise.allSettled(tasks);
  return { ok: results.some((r) => r.status === "sent") || results.every((r) => r.status === "skipped"), results };
}

export async function dispatchOrderNotificationById(
  orderId: string,
  newStatus: NotificationTrigger,
  opts?: { service?: any }
) {
  const service = opts?.service || getServiceClient();
  const order = await loadSbOrderForNotification(service, orderId);
  if (!order) return { ok: false, results: [{ channel: "sms", status: "failed", error: "Order not found" } as NotificationResult] };
  return dispatchOrderNotification(order, newStatus, { service });
}
