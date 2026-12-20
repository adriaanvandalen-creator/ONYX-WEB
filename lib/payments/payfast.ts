import { createHash, timingSafeEqual } from "node:crypto";
import { resolve4 } from "node:dns/promises";
import type { BillingInterval } from "@prisma/client";
import { AppError } from "../errors";
import { clientIp, inCidr } from "../ip";
import { WebhookRejected, type AmountChange, type CheckoutInput, type PaymentProvider, type SubscriptionHandle, type WebhookEvent } from "./types";

/**
 * PayFast adapter. Field order, signature rules, hosts and IP ranges follow
 * developers.payfast.co.za (docs and API reference, read December 2026).
 */
export interface PayFastConfig {
  merchantId: string;
  merchantKey: string;
  passphrase: string;
  sandbox: boolean;
  appUrl: string;
}

const HOSTS = ["www.payfast.co.za", "sandbox.payfast.co.za", "w1w.payfast.co.za", "w2w.payfast.co.za"];
const RANGES = ["197.97.145.144/28", "41.74.179.192/27", "102.216.36.0/28", "102.216.36.128/28", "144.126.193.139/32"];
const FREQUENCY: Record<BillingInterval, number> = { MONTHLY: 3, QUARTERLY: 4, YEARLY: 6 };

/** PHP urlencode(): upper-case hex, spaces as +, and !'()*~ encoded. */
export const phpEncode = (v: string) =>
  encodeURIComponent(v)
    .replace(/[!'()*~]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/%20/g, "+");
const md5 = (s: string) => createHash("md5").update(s).digest("hex");
const rand = (cents: number) => (cents / 100).toFixed(2);
const sameHash = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const sast = (d: Date) => new Date(d.getTime() + 2 * 3600_000).toISOString();

/** Checkout signature: non-blank fields in documentation order, then the passphrase. */
export function checkoutSignature(fields: [string, string][], passphrase: string) {
  const s = fields.filter(([, v]) => v !== "").map(([k, v]) => `${k}=${phpEncode(v.trim())}`).join("&");
  return md5(`${s}&passphrase=${phpEncode(passphrase.trim())}`);
}

/** ITN parameter string: every posted field up to `signature`, in the order received, blanks included. */
export function itnParamString(fields: [string, string][]) {
  const end = fields.findIndex(([k]) => k === "signature");
  return (end < 0 ? fields : fields.slice(0, end)).map(([k, v]) => `${k}=${phpEncode(v)}`).join("&");
}
export const itnSignature = (params: string, passphrase: string) => md5(`${params}&passphrase=${phpEncode(passphrase.trim())}`);

/** API signature: headers, body and passphrase sorted by name. */
export function apiSignature(values: Record<string, string>, passphrase: string) {
  const all: Record<string, string> = { ...values, passphrase };
  return md5(Object.keys(all).sort().filter((k) => all[k] !== "").map((k) => `${k}=${phpEncode(all[k])}`).join("&"));
}

export class PayFastProvider implements PaymentProvider {
  readonly name = "payfast" as const;
  constructor(private readonly cfg: PayFastConfig) {}

  private get host() {
    return this.cfg.sandbox ? "sandbox.payfast.co.za" : "www.payfast.co.za";
  }

  /** The signed form the browser posts to PayFast. */
  checkoutForm(i: CheckoutInput): { action: string; fields: [string, string][] } {
    const [first = "", ...rest] = (i.customer.name ?? "").split(" ");
    const fields: [string, string][] = [
      ["merchant_id", this.cfg.merchantId],
      ["merchant_key", this.cfg.merchantKey],
      ["return_url", i.returnUrl],
      ["cancel_url", i.cancelUrl],
      ["notify_url", i.notifyUrl],
      ["name_first", first.slice(0, 100)],
      ["name_last", rest.join(" ").slice(0, 100)],
      ["email_address", i.customer.email ?? ""],
      ["m_payment_id", i.reference],
      ["amount", rand(i.amountCents)],
      ["item_name", i.itemName.slice(0, 100)],
      ["item_description", i.description.slice(0, 255)],
      ["custom_str1", i.reference],
      ["subscription_type", "1"],
      ["billing_date", sast(i.nextBillingDate).slice(0, 10)],
      ["recurring_amount", rand(i.recurringCents)],
      ["frequency", String(FREQUENCY[i.interval])],
      ["cycles", "0"],
    ];
    const present = fields.map(([k, v]) => [k, v.trim()] as [string, string]).filter(([, v]) => v !== "");
    return { action: `https://${this.host}/eng/process`, fields: [...present, ["signature", checkoutSignature(present, this.cfg.passphrase)]] };
  }

  /**
   * PayFast takes a form POST, so the redirect page rebuilds the signed form and
   * submits it. Keeping it out of the URL keeps the buyer's email out of logs.
   */
  async createSubscriptionCheckout(input: CheckoutInput) {
    return { redirectUrl: `${this.cfg.appUrl}/checkout/redirect/${input.reference}`, reference: input.reference };
  }

  private async api(method: "PUT" | "PATCH" | "POST", path: string, body: Record<string, string> = {}) {
    const headers: Record<string, string> = { "merchant-id": this.cfg.merchantId, version: "v1", timestamp: `${sast(new Date()).slice(0, 19)}+02:00` };
    const res = await fetch(`https://api.payfast.co.za${path}${this.cfg.sandbox ? "?testing=true" : ""}`, {
      method,
      headers: { ...headers, signature: apiSignature({ ...headers, ...body }, this.cfg.passphrase), "content-type": "application/json" },
      body: Object.keys(body).length ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => null)) as { status?: string; data?: { response?: unknown; message?: string } } | null;
    if (!res.ok || json?.status === "failed" || json?.data?.response === false) {
      throw new AppError("PAYMENT", `PayFast refused the request: ${json?.data?.message ?? json?.data?.response ?? res.status}`);
    }
  }

  async cancelSubscription(s: SubscriptionHandle) {
    await this.api("PUT", `/subscriptions/${encodeURIComponent(s.id)}/cancel`);
  }

  async updateSubscriptionAmount(s: SubscriptionHandle, change: AmountChange) {
    await this.api("PATCH", `/subscriptions/${encodeURIComponent(s.id)}/update`, { amount: String(change.amountCents) });
  }

  async refundPayment(paymentRef: string, amountCents?: number, reason = "Refund requested") {
    if (!amountCents) throw new AppError("PAYMENT", "PayFast needs a refund amount.");
    await this.api("POST", `/refunds/${encodeURIComponent(paymentRef)}`, { amount: String(amountCents), reason: reason.slice(0, 255).padEnd(3, "."), notify_buyer: "1", notify_merchant: "0" });
  }

  /** Signature, merchant, source address and server confirmation. The webhook processor then checks the amount against the order. */
  async verifyWebhook(req: Request): Promise<WebhookEvent> {
    const fields = [...new URLSearchParams(await req.text())] as [string, string][];
    const data = Object.fromEntries(fields);
    const params = itnParamString(fields);

    if (!data.signature || !sameHash(itnSignature(params, this.cfg.passphrase), data.signature)) throw new WebhookRejected("Bad ITN signature");
    if (data.merchant_id !== this.cfg.merchantId) throw new WebhookRejected("ITN is for another merchant");

    const ip = clientIp(req.headers);
    if (!RANGES.some((r) => inCidr(ip, r))) {
      const resolved = (await Promise.all(HOSTS.map((h) => resolve4(h).catch(() => [] as string[])))).flat();
      if (!resolved.includes(ip)) throw new WebhookRejected(`ITN came from an unknown address (${ip})`);
    }

    const check = await fetch(`https://${this.host}/eng/query/validate`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: params,
      signal: AbortSignal.timeout(15_000),
    });
    if ((await check.text()).trim() !== "VALID") throw new WebhookRejected("PayFast did not confirm the ITN");

    return parseItn(data);
  }
}

/** Maps a verified ITN to our event shape. */
export function parseItn(data: Record<string, string>): WebhookEvent {
  const base = { reference: data.m_payment_id || data.custom_str1 || undefined, subscriptionId: data.token || undefined, raw: data as Record<string, unknown> };
  const amountCents = data.amount_gross ? Math.round(Number(data.amount_gross) * 100) : undefined;
  const id = (suffix: string) => `payfast:${data.pf_payment_id}:${suffix}`;
  switch (data.payment_status) {
    case "COMPLETE":
      return { ...base, id: id("complete"), type: "payment.succeeded", paymentRef: data.pf_payment_id, amountCents };
    case "CANCELLED":
      return { ...base, id: `payfast:${data.token || data.pf_payment_id}:cancelled`, type: "subscription.cancelled" };
    case "FAILED":
      return { ...base, id: id("failed"), type: "payment.failed", paymentRef: data.pf_payment_id, amountCents, reason: "Declined by PayFast" };
    default:
      return { ...base, id: id(data.payment_status ?? "unknown"), type: "ignored" };
  }
}
