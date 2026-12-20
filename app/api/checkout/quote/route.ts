import { route } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { quote } from "@/lib/subscriptions/service";
import { quoteSchema } from "@/lib/validation/public";

/** Checks a promo code. Signed in and rate limited, so codes cannot be guessed in bulk. */
export const POST = route({ auth: "user", schema: quoteSchema, limit: { scope: "quote", max: 10, windowSeconds: 60 } }, async ({ input }) => {
  const pkg = await prisma.package.findFirst({ where: { id: input.packageId, visible: true, archivedAt: null } });
  if (!pkg) throw new AppError("NOT_FOUND", "That package is no longer available.");
  const { todayCents, recurringCents, discountCents, promo } = await quote(pkg, input.promoCode);
  return { todayCents, recurringCents, discountCents, promo };
});
