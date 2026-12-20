import { route } from "@/lib/api";
import { createCheckout } from "@/lib/subscriptions/service";
import { checkoutSchema } from "@/lib/validation/public";

export const POST = route({ auth: "user", schema: checkoutSchema, limit: { scope: "checkout", max: 10, windowSeconds: 60 } }, async ({ input, user }) => createCheckout(user, input));
