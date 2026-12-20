import { revalidateTag } from "next/cache";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { createPackage } from "@/lib/dashboard/packages";
import { prisma } from "@/lib/prisma";
import { orderSchema, packageSchema } from "@/lib/validation/dashboard";

export const POST = route({ auth: "staff", permission: "canManageProducts", schema: packageSchema }, async ({ input, user, ip }) => createPackage(input, user, ip));

/** Saves the order the packages are shown in. */
export const PUT = route({ auth: "staff", permission: "canManageProducts", schema: orderSchema }, async ({ input, user, ip }) => {
  await prisma.$transaction([...input.ids.map((id, sortOrder) => prisma.package.updateMany({ where: { id }, data: { sortOrder } })), audit({ actor: user, action: "package.reordered", entity: "Package", after: { order: input.ids }, ip })]);
  revalidateTag("packages");
});
