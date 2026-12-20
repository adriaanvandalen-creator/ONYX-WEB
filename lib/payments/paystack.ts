import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { BillingInterval } from "@prisma/client";
import { AppError } from "../errors";
import { WebhookRejected, type AmountChange, type CheckoutInput, type PaymentProvider, type SubscriptionHandle, type WebhookEvent } from "./types";

/**
 * Paystack adapter. Endpoints and bodies follow the official OpenAPI spec
 * (github.com/PaystackOSS/openapi). Amounts are in cents for ZAR.
 *
 * The first payment is an ordinary card charge for today's amount. Once it
 * succeeds we create the subscription on that card, starting next cycle. That
 * keeps first-month promo codes exact, which a plan-based checkout cannot do
 * because the plan amount replaces the transaction amount.
 */
type Json = Record<string, unknown>;

const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});
const str = (v: unknown) => (typeof v === "string" && v ? v : typeof v === "number" ? String(v) : undefined);

export const paystackSignature = (body: string, secret: string) => createHmac("sha512", secret).update(body).digest("hex");

export class PaystackProvider implements PaymentProvider {
  readonly name = "paystack" as const;
  constructor(private readonly cfg: { secretKey: string }) {}

  private async api(method: "GET" | "POST", path: string, body?: Json): Promise<Json> {
    const res = await fetch(`https://api.paystack.co${path}`, {
      method,
      headers: { authorization: `Bearer ${this.cfg.secretKey}`, "content-type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: unknown };
    if (!res.ok || !json.status) throw new AppError("PAYMENT", `Paystack refused the request: ${json.message ?? res.status}`);
    return obj(json.data);
  }

  async createSubscriptionCheckout(i: CheckoutInput) {
    if (!i.customer.email) throw new AppError("VALIDATION", "Add an email address to your account first. Paystack sends receipts there.");
    const data = await this.api("POST", "/transaction/initialize", {
      email: i.customer.email,
      amount: i.amountCents,
      currency: "ZAR",
      reference: i.reference,
      callback_url: i.returnUrl,
      // Only card payments leave an authorization we can charge again next month.
      channels: ["card"],
      metadata: { reference: i.reference, cancel_action: i.cancelUrl, item: i.itemName },
    });
    const url = str(data.authorization_url);
    if (!url) throw new AppError("PAYMENT", "Paystack did not return a payment page.");
    return { redirectUrl: url, reference: i.reference };
  }

  /** Creates the recurring subscription on the card that just paid. */
  async startSubscription(input: { customer: string; authorization: string; amountCents: number; itemName: string; interval: BillingInterval; startDate: Date }): Promise<SubscriptionHandle> {
    // The plan API offers daily, weekly, monthly, biannually and annually. There is no quarterly.
    const interval = { MONTHLY: "monthly", QUARTERLY: null, YEARLY: "annually" }[input.interval];
    if (!interval) throw new AppError("PAYMENT", "Paystack cannot bill quarterly. Use monthly or yearly for this package.");
    const plan = await this.api("POST", "/plan", { name: `${input.itemName} R${(input.amountCents / 100).toFixed(2)}`, amount: input.amountCents, interval, currency: "ZAR" });
    const sub = await this.api("POST", "/subscription", { customer: input.customer, plan: plan.plan_code, authorization: input.authorization, start_date: input.startDate.toISOString() });
    return { id: String(sub.subscription_code), token: str(sub.email_token) ?? null };
  }

  async cancelSubscription(s: SubscriptionHandle) {
    const token = s.token ?? str((await this.api("GET", `/subscription/${encodeURIComponent(s.id)}`)).email_token);
    await this.api("POST", "/subscription/disable", { code: s.id, token });
  }

  async updateSubscriptionAmount(s: SubscriptionHandle, change: AmountChange) {
    // A Paystack subscription is tied to its plan, so start the new one first and only then stop the old.
    const current = await this.api("GET", `/subscription/${encodeURIComponent(s.id)}`);
    const customer = str(obj(current.customer).customer_code), authorization = str(obj(current.authorization).authorization_code);
    if (!customer || !authorization) throw new AppError("PAYMENT", "Paystack has no saved card for this subscriber.");
    const next = await this.startSubscription({ customer, authorization, amountCents: change.amountCents, itemName: change.itemName, interval: change.interval, startDate: change.nextBillingDate });
    await this.cancelSubscription({ id: s.id, token: s.token ?? str(current.email_token) });
    return next;
  }

  async refundPayment(paymentRef: string, amountCents?: number, reason?: string) {
    await this.api("POST", "/refund", { transaction: paymentRef, ...(amountCents ? { amount: amountCents } : {}), currency: "ZAR", merchant_note: reason });
  }

  async verifyWebhook(req: Request): Promise<WebhookEvent> {
    const body = await req.text();
    const got = Buffer.from(req.headers.get("x-paystack-signature") ?? ""), want = Buffer.from(paystackSignature(body, this.cfg.secretKey));
    if (got.length !== want.length || !timingSafeEqual(got, want)) throw new WebhookRejected("Bad Paystack signature");
    return parsePaystackEvent(body);
  }
}

/** Maps a verified Paystack event to our event shape. */
export function parsePaystackEvent(body: string): WebhookEvent {
  const payload = JSON.parse(body) as { event: string; data: Json };
  const d = obj(payload.data), meta = obj(d.metadata), auth = obj(d.authorization), customer = obj(d.customer), tx = obj(d.transaction);
  const subscriptionId = str(d.subscription_code) ?? str(obj(d.subscription).subscription_code);
  const ref = str(d.reference) ?? str(tx.reference) ?? str(d.transaction_reference);
  const bodyId = createHash("sha256").update(body).digest("hex").slice(0, 24);
  const base = { raw: payload as unknown as Json, subscriptionId, subscriptionToken: str(d.email_token) };
  const amountCents = typeof d.amount === "number" ? d.amount : undefined;

  switch (payload.event) {
    case "charge.success": {
      const reference = str(meta.reference);
      // Renewals also raise charge.success, but without our metadata or the
      // subscription code. invoice.update carries both, so renewals are taken from there.
      if (!reference) return { ...base, id: `paystack:charge:${str(d.id) ?? bodyId}`, type: "ignored" };
      const authorization = str(auth.authorization_code), who = str(customer.customer_code);
      return {
        ...base,
        id: `paystack:charge:${str(d.id) ?? bodyId}`,
        type: "payment.succeeded",
        reference,
        paymentRef: ref,
        amountCents,
        followUp: auth.reusable !== false && authorization && who ? { kind: "paystack.subscribe", customer: who, authorization } : undefined,
      };
    }
    case "invoice.update": {
      const paid = d.paid === true || d.paid === 1;
      return { ...base, id: `paystack:invoice:${str(d.invoice_code) ?? bodyId}:${paid ? "paid" : "open"}`, type: paid ? "payment.succeeded" : "ignored", paymentRef: ref, amountCents: typeof tx.amount === "number" ? tx.amount : amountCents };
    }
    case "invoice.payment_failed":
      return { ...base, id: `paystack:invoice:${str(d.invoice_code) ?? bodyId}:failed`, type: "payment.failed", paymentRef: str(d.invoice_code), amountCents, reason: str(d.description) ?? "The card was declined" };
    case "subscription.create":
      return { ...base, id: `paystack:sub:${subscriptionId}:create`, type: "subscription.activated" };
    case "subscription.disable":
      return { ...base, id: `paystack:sub:${subscriptionId}:disable`, type: d.status === "complete" ? "subscription.expired" : "subscription.cancelled" };
    case "subscription.not_renew":
      return { ...base, id: `paystack:sub:${subscriptionId}:not_renew`, type: "subscription.cancelled" };
    case "refund.processed":
      return { ...base, id: `paystack:refund:${str(d.id) ?? bodyId}`, type: "refund.processed", paymentRef: ref, amountCents: amountCents ?? (Number(d.amount) || undefined) };
    default:
      return { ...base, id: `paystack:${payload.event}:${bodyId}`, type: "ignored" };
  }
}
