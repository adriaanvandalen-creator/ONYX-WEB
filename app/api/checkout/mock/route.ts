import { z } from "zod";
import { route } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { MockProvider, mockAllowed, providerByName } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { processWebhook } from "@/lib/subscriptions/service";

/** Plays the part of a gateway: builds a signed event and puts it through the same checks as a real one. */
export const POST = route({ auth: "user", schema: z.object({ reference: z.string().max(60), outcome: z.enum(["paid", "failed", "cancelled"]) }), limit: { scope: "checkout", max: 10, windowSeconds: 60 } }, async ({ req, input, user }) => {
  if (!mockAllowed()) throw new AppError("NOT_FOUND", "Not found.");
  const order = await prisma.order.findUnique({ where: { reference: input.reference } });
  if (!order || order.userId !== user.id || order.provider !== "mock") throw new AppError("NOT_FOUND", "Order not found.");
  const mock = providerByName("mock") as MockProvider;
  const type = ({ paid: "payment.succeeded", failed: "payment.failed", cancelled: "subscription.cancelled" } as const)[input.outcome];
  const { body, signature } = mock.event({ type, reference: order.reference, amountCents: order.amountCents, reason: input.outcome === "failed" ? "Card declined" : undefined });
  await processWebhook("mock", await mock.verifyWebhook(new Request(req.url, { method: "POST", body, headers: { "x-mock-signature": signature } })));
  return { next: input.outcome === "paid" ? `/checkout/success?ref=${order.reference}` : `/checkout/cancelled?ref=${order.reference}` };
});
