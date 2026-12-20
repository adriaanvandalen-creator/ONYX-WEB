import "server-only";
import { env } from "../env";
import { AppError } from "../errors";
import { getSettings } from "../settings";
import { MockProvider } from "./mock";
import { PayFastProvider } from "./payfast";
import { PaystackProvider } from "./paystack";
import type { PaymentProvider, ProviderName } from "./types";

export * from "./types";
export { MockProvider, PayFastProvider, PaystackProvider };

export const mockAllowed = () => env.NODE_ENV !== "production" || env.ALLOW_MOCK_PAYMENTS;

/** Which gateways have credentials. Shown in dashboard settings. */
export function providerStatus(): Record<ProviderName, boolean> {
  return {
    payfast: Boolean(env.PAYFAST_MERCHANT_ID && env.PAYFAST_MERCHANT_KEY && env.PAYFAST_PASSPHRASE),
    paystack: Boolean(env.PAYSTACK_SECRET_KEY),
    mock: mockAllowed(),
  };
}

/** A specific gateway. Existing subscriptions always use the one that created them. */
export function providerByName(name: string): PaymentProvider {
  if (!providerStatus()[name as ProviderName]) throw new AppError("UNAVAILABLE", `The ${name} payment gateway is not configured.`);
  if (name === "payfast") return new PayFastProvider({ merchantId: env.PAYFAST_MERCHANT_ID!, merchantKey: env.PAYFAST_MERCHANT_KEY!, passphrase: env.PAYFAST_PASSPHRASE!, sandbox: env.PAYFAST_SANDBOX, appUrl: env.APP_URL });
  if (name === "paystack") return new PaystackProvider({ secretKey: env.PAYSTACK_SECRET_KEY! });
  return new MockProvider({ secret: env.AUTH_SECRET, appUrl: env.APP_URL });
}

/** The gateway new checkouts use: the dashboard choice, or PAYMENT_PROVIDER. */
export async function activeProvider(): Promise<PaymentProvider> {
  const { billing } = await getSettings();
  return providerByName(billing.provider === "env" ? env.PAYMENT_PROVIDER : billing.provider);
}
