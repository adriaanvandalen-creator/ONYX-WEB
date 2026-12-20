import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { WebhookRejected, type CheckoutInput, type PaymentProvider, type WebhookEvent, type WebhookType } from "./types";

/**
 * Pretend gateway for local work and demos. Its payment page posts a signed
 * webhook through the same processor as the real ones.
 */
export class MockProvider implements PaymentProvider {
  readonly name = "mock" as const;
  constructor(private readonly cfg: { secret: string; appUrl: string }) {}

  sign(body: string) {
    return createHmac("sha256", this.cfg.secret).update(`mock|${body}`).digest("hex");
  }
  async createSubscriptionCheckout(input: CheckoutInput) {
    return { redirectUrl: `${this.cfg.appUrl}/checkout/mock/${input.reference}`, reference: input.reference };
  }
  async cancelSubscription() {}
  async updateSubscriptionAmount() {}
  async refundPayment() {}

  /** Builds and signs an event body, as the fake gateway would. */
  event(e: { type: WebhookType; reference?: string; subscriptionId?: string; amountCents?: number; id?: string; paymentRef?: string; reason?: string }) {
    const body = JSON.stringify({ id: `mock:${randomUUID()}`, paymentRef: `MOCK-${randomUUID().slice(0, 12).toUpperCase()}`, ...e });
    return { body, signature: this.sign(body) };
  }

  async verifyWebhook(req: Request): Promise<WebhookEvent> {
    const body = await req.text();
    const got = Buffer.from(req.headers.get("x-mock-signature") ?? ""), want = Buffer.from(this.sign(body));
    if (got.length !== want.length || !timingSafeEqual(got, want)) throw new WebhookRejected("Bad mock signature");
    const d = JSON.parse(body) as Omit<WebhookEvent, "raw">;
    return { ...d, raw: d as unknown as Record<string, unknown> };
  }
}
