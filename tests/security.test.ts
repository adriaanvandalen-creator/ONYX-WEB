import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/session", () => ({ assertStaff: async () => null, getCurrentUser: async () => null }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { assertSameOrigin } = await import("@/lib/api");
const { bearerMatches, parseIdentifier } = await import("@/lib/entitlements");
const { MockProvider, PaystackProvider, WebhookRejected } = await import("@/lib/payments");
const { checkoutSignature, itnParamString, itnSignature, phpEncode } = await import("@/lib/payments/payfast");
const { paystackSignature } = await import("@/lib/payments/paystack");
const { mediaUrl, sniffImage, verifyMedia } = await import("@/lib/storage");
const { sanitizeHtml } = await import("@/lib/sanitize");
const { safePath } = await import("@/lib/utils");

const md5 = (s: string) => createHash("md5").update(s).digest("hex");

describe("PayFast signatures", () => {
  it("encodes the way PHP does", () => expect(phpEncode("Frikkie's Café (VIP+)~")).toBe("Frikkie%27s+Caf%C3%A9+%28VIP%2B%29%7E"));
  it("skips empty fields at checkout and keeps them in notifications", () => {
    const fields: [string, string][] = [["merchant_id", "10000100"], ["name_last", ""], ["amount", "250.00"]];
    expect(checkoutSignature(fields, "jt7 NOe")).toBe(md5("merchant_id=10000100&amount=250.00&passphrase=jt7+NOe"));
    expect(itnParamString([...fields, ["signature", "x"], ["later", "y"]])).toBe("merchant_id=10000100&name_last=&amount=250.00");
    expect(itnSignature("a=1", "secret")).toBe(md5("a=1&passphrase=secret"));
  });
});

describe("webhook verification", () => {
  const post = (body: string, headers: Record<string, string>) => new Request("https://onyx.test/api/webhooks/x", { method: "POST", body, headers });
  it("accepts a Paystack event only with the right signature", async () => {
    const p = new PaystackProvider({ secretKey: "sk_test_x" }), body = JSON.stringify({ event: "charge.success", data: { id: 1, reference: "T1", amount: 25000, metadata: { reference: "ORD-1" } } });
    await expect(p.verifyWebhook(post(body, { "x-paystack-signature": paystackSignature(body, "sk_test_x") }))).resolves.toMatchObject({ type: "payment.succeeded", reference: "ORD-1", amountCents: 25000 });
    await expect(p.verifyWebhook(post(body.replace("25000", "1"), { "x-paystack-signature": paystackSignature(body, "sk_test_x") }))).rejects.toBeInstanceOf(WebhookRejected);
    await expect(p.verifyWebhook(post(body, {}))).rejects.toBeInstanceOf(WebhookRejected);
  });
  it("accepts a test payment only with the right signature", async () => {
    const m = new MockProvider({ secret: "s", appUrl: "https://onyx.test" }), { body, signature } = m.event({ type: "payment.succeeded", reference: "ORD-1" });
    await expect(m.verifyWebhook(post(body, { "x-mock-signature": signature }))).resolves.toMatchObject({ reference: "ORD-1" });
    await expect(m.verifyWebhook(post(`${body} `, { "x-mock-signature": signature }))).rejects.toBeInstanceOf(WebhookRejected);
  });
});

describe("cross-site requests", () => {
  const req = (headers: Record<string, string>, method = "POST") => new NextRequest("https://onyx.test/api/tickets", { method, headers });
  it("allows the site itself and any read", () => {
    expect(() => assertSameOrigin(req({ origin: "https://onyx.test", "sec-fetch-site": "same-origin" }))).not.toThrow();
    expect(() => assertSameOrigin(req({}, "GET"))).not.toThrow();
  });
  it.each([[{ origin: "https://evil.test" }], [{ origin: "https://onyx.test", "sec-fetch-site": "cross-site" }], [{ "sec-fetch-site": "same-site" }], [{}]])("blocks %j", (h) => expect(() => assertSameOrigin(req(h as Record<string, string>))).toThrow());
});

describe("keys, links and input", () => {
  it("compares the server key", () => {
    expect(bearerMatches("Bearer abc", "abc")).toBe(true);
    for (const h of [null, "", "abc", "Bearer ", "Bearer abd"]) expect(bearerMatches(h, "abc")).toBe(false);
    expect(bearerMatches("Bearer undefined", undefined)).toBe(false);
  });
  it("reads FiveM identifiers and refuses the rest", () => {
    expect(parseIdentifier("license:ABC123")).toEqual({ field: "licenseId", value: "abc123" });
    expect(parseIdentifier("steam:110000112345678")).toEqual({ field: "steamHex", value: "110000112345678" });
    for (const bad of ["ip:127.0.0.1", "license:", "license:a b", "' OR 1=1"]) expect(parseIdentifier(bad)).toBeNull();
  });
  it("signs upload links and lets them expire", () => {
    const url = new URL(mediaUrl("media:cars/abc.webp"), "https://onyx.test"), exp = Number(url.searchParams.get("e")), sig = url.searchParams.get("s")!;
    expect(verifyMedia("cars/abc.webp", exp, sig)).toBe(true);
    expect(verifyMedia("cars/other.webp", exp, sig)).toBe(false);
    expect(verifyMedia("cars/abc.webp", exp + 86_400, sig)).toBe(false);
    expect(verifyMedia("cars/abc.webp", 1, sig)).toBe(false);
  });
  it("goes by a file's bytes, not its name", () => {
    expect(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImage(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
  });
  it("cleans news posts", () => {
    const html = sanitizeHtml('<h2>Hi</h2><script>alert(1)</script><p onclick="x()">a <a href="javascript:alert(1)">b</a></p><iframe src="https://evil.test"></iframe>');
    expect(html).toContain("<h2>Hi</h2>");
    expect(html).not.toMatch(/script|onclick|javascript|iframe/i);
  });
  it("only sends people back to pages on this site", () => {
    expect(safePath("/account?tab=cars")).toBe("/account?tab=cars");
    for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", "javascript:alert(1)", ""]) expect(safePath(bad)).toBe("/account");
  });
});
