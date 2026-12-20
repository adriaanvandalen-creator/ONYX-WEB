import { z } from "zod";
import { route } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

/** The success page asks this until the gateway's webhook has landed. */
export const GET = route({ auth: "user", schema: z.object({ ref: z.string().max(60) }), limit: { scope: "checkout-status", max: 60, windowSeconds: 60 } }, async ({ input, user }) => {
  const order = await prisma.order.findUnique({ where: { reference: input.ref }, select: { userId: true, status: true } });
  if (!order || order.userId !== user.id) throw new AppError("NOT_FOUND", "Order not found.");
  return { status: order.status };
});
