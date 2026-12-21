import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  normalizeMalawiPhone,
  buildSmsMessage,
  buildEmailHtml,
  dispatchOrderNotification,
  type OrderLike,
} from "../../api/_lib/notifications";

const baseOrder: OrderLike = {
  id: "11111111-1111-1111-1111-111111111111",
  orderNumber: "A1B2C3D4",
  customerName: "Thabo Moyo",
  customerPhone: "0991234567",
  customerEmail: "thabo@example.com",
  deliveryArea: "Ndirande, Blantyre",
  totalMwk: 45000,
  amountPaidMwk: 45000,
  codBalanceMwk: 0,
  items: [
    { name: "Graphic Tee", quantity: 1, price: 25000, size: "L", color: "Black" },
    { name: "Cargo Shorts", quantity: 1, price: 20000, size: "M", color: "Olive" },
  ],
};

describe("normalizeMalawiPhone", () => {
  it("normalizes local 0-prefixed numbers", () => {
    expect(normalizeMalawiPhone("0991234567")).toBe("265991234567");
    expect(normalizeMalawiPhone("0888 000 000")).toBe("265888000000");
    expect(normalizeMalawiPhone("+265-31-123-4567")).toBe("265311234567");
  });

  it("accepts already-normalized numbers", () => {
    expect(normalizeMalawiPhone("265991234567")).toBe("265991234567");
  });

  it("rejects invalid numbers", () => {
    expect(normalizeMalawiPhone("12345")).toBeNull();
    expect(normalizeMalawiPhone("")).toBeNull();
    expect(normalizeMalawiPhone("+1 555 123 4567")).toBeNull();
  });
});

describe("buildSmsMessage", () => {
  it("builds SB-branded messages under 160 chars", () => {
    const confirmed = buildSmsMessage(baseOrder, "confirmed");
    const dispatched = buildSmsMessage({ ...baseOrder, riderName: "Yamikani" }, "dispatched");
    const delivered = buildSmsMessage(baseOrder, "delivered");
    const delayed = buildSmsMessage({ ...baseOrder, delayReason: "rain", newEta: "5pm today" }, "delayed");

    for (const msg of [confirmed, dispatched, delivered, delayed]) {
      expect(msg.length).toBeLessThanOrEqual(160);
      expect(msg).toContain("SB");
      expect(msg).toContain("#A1B2C3D4");
    }
    expect(dispatched).toContain("Yamikani");
    expect(delayed).toContain("rain");
    expect(delayed).toContain("5pm today");
  });
});

describe("buildEmailHtml", () => {
  it("includes item details, total, delivery area, store link, and WhatsApp support", () => {
    const html = buildEmailHtml(baseOrder, "confirmed");
    expect(html).toContain("Graphic Tee");
    expect(html).toContain("Size: L");
    expect(html).toContain("Color: Black");
    expect(html).toContain("MWK 45,000");
    expect(html).toContain("Ndirande, Blantyre");
    expect(html).toContain("streetwear-blantyre.vercel.app");
    expect(html).toContain("wa.me/265884565963");
  });
});

describe("dispatchOrderNotification", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env.TELCOMW_API_KEY = "test-key";
    process.env.TELCOMW_PASSWORD = "test-pass";
    process.env.TELCOMW_SENDER_ID = "WEARSB";
    process.env.BREVO_API_KEY = "brevo-test";
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("sends SMS + email and logs both as sent (mocked providers)", async () => {
    const inserts: any[] = [];
    const service = {
      from: (table: string) => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              eq: () => ({
                eq: () => ({
                  maybeSingle: async () => ({ data: null, error: null }),
                }),
              }),
            }),
          }),
        }),
        insert: async (row: any) => {
          inserts.push({ table, row });
          return { error: null };
        },
      }),
    };

    global.fetch = vi.fn(async (url: any) => {
      if (String(url).includes("brevo")) {
        return new Response(JSON.stringify({ messageId: "<msg@brevo>" }), { status: 201 });
      }
      return new Response(JSON.stringify({
        type: "success",
        msg: "send",
        code: "200",
        feedback: [{ status: 2, cost: 20, msdn: "265991234567", chars: 120, code: 200, id: "nexp7hdwhmfu" }],
      }), { status: 200 });
    }) as any;

    const result = await dispatchOrderNotification(baseOrder, "confirmed", { service: service as any });

    expect(result.ok).toBe(true);
    expect(result.results).toEqual(expect.arrayContaining([
      expect.objectContaining({ channel: "sms", status: "sent", providerMessageId: "nexp7hdwhmfu", providerCost: 20 }),
      expect.objectContaining({ channel: "email", status: "sent", providerMessageId: "<msg@brevo>" }),
    ]));
    expect(inserts.filter((i) => i.table === "notification_logs")).toHaveLength(2);
  });

  it("is idempotent: skips when a sent log already exists", async () => {
    const service = {
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              eq: () => ({
                eq: () => ({
                  maybeSingle: async () => ({ data: { id: "log-1" }, error: null }),
                }),
              }),
            }),
          }),
        }),
        insert: async () => ({ error: null }),
      }),
    };
    global.fetch = vi.fn();

    const result = await dispatchOrderNotification(baseOrder, "dispatched", { service: service as any });

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result.results.every((r) => r.status === "skipped")).toBe(true);
  });

  it("skips email when no customer email is provided (delayed is SMS only)", async () => {
    const service = {
      from: () => ({
        select: () => ({ eq: () => ({ eq: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }) }) }),
        insert: async () => ({ error: null }),
      }),
    };
    global.fetch = vi.fn(async () => new Response(JSON.stringify({ type: "success", code: "200", feedback: [{ id: "x", cost: 20 }] }), { status: 200 })) as any;

    const result = await dispatchOrderNotification({ ...baseOrder, customerEmail: null }, "delayed", { service: service as any });

    expect(result.results.find((r) => r.channel === "sms")?.status).toBe("sent");
    expect(result.results.find((r) => r.channel === "email")).toBeUndefined();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});
