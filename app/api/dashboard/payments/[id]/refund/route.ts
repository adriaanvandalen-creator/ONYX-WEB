import { route } from "@/lib/api";
import { refundPayment } from "@/lib/subscriptions/service";
import { refundSchema } from "@/lib/validation/dashboard";

export const POST = route({ auth: "staff", permission: "canRefund", schema: refundSchema }, async ({ params, input, user, ip }) => {
  await refundPayment(params.id, { amountCents: input.amount, reason: input.reason, endSubscription: input.endSubscription, actor: user, ip });
});
