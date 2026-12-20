import type { BillingInterval } from "@prisma/client";

export type ProviderName = "payfast" | "paystack" | "mock";

export interface CheckoutInput {
  reference: string;
  itemName: string;
  description: string;
  /** Charged today. */
  amountCents: number;
  /** Charged on every later cycle. */
  recurringCents: number;
  interval: BillingInterval;
  /** When the first recurring charge is due. */
  nextBillingDate: Date;
  customer: { email: string | null; name: string | null };
  returnUrl: string;
  cancelUrl: string;
  notifyUrl: string;
}

export type WebhookType = "subscription.activated" | "payment.succeeded" | "payment.failed" | "subscription.cancelled" | "subscription.expired" | "refund.processed";

export interface WebhookEvent {
  /** Unique per fact. Repeats with the same ID are ignored. */
  id: string;
  type: WebhookType | "ignored";
  /** Our order reference, when the gateway echoes it. */
  reference?: string;
  subscriptionId?: string;
  subscriptionToken?: string;
  /** The gateway's payment reference. */
  paymentRef?: string;
  amountCents?: number;
  reason?: string;
  raw: Record<string, unknown>;
  /** Extra work the gateway needs once we have accepted the payment. */
  followUp?: { kind: "paystack.subscribe"; customer: string; authorization: string };
}

export interface SubscriptionHandle {
  id: string;
  token?: string | null;
}

export interface AmountChange {
  amountCents: number;
  itemName: string;
  interval: BillingInterval;
  nextBillingDate: Date;
}

export interface PaymentProvider {
  readonly name: ProviderName;
  createSubscriptionCheckout(input: CheckoutInput): Promise<{ redirectUrl: string; reference: string }>;
  cancelSubscription(subscription: SubscriptionHandle): Promise<void>;
  refundPayment(paymentRef: string, amountCents?: number, reason?: string): Promise<void>;
  /** Throws WebhookRejected when the request is not genuine. */
  verifyWebhook(req: Request): Promise<WebhookEvent>;
  /** Changes what an existing subscriber pays. Returns a new handle if the gateway had to recreate the subscription. */
  updateSubscriptionAmount(subscription: SubscriptionHandle, change: AmountChange): Promise<SubscriptionHandle | void>;
}

export class WebhookRejected extends Error {}
