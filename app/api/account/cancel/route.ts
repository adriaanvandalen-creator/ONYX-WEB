import { route } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { cancelSubscription, currentSubscription } from "@/lib/subscriptions/service";
import { cancelSchema } from "@/lib/validation/public";

export const POST = route({ auth: "user", schema: cancelSchema, limit: { scope: "cancel", max: 5, windowSeconds: 60 } }, async ({ input, user, ip }) => {
  const sub = await currentSubscription(user.id);
  if (!sub) throw new AppError("NOT_FOUND", "You have no active subscription.");
  await cancelSubscription(sub.id, { reason: [input.reason, input.detail].filter(Boolean).join(": "), actor: user, ip });
  return { until: sub.currentPeriodEnd.toISOString() };
});
