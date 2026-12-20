import { revalidateTag } from "next/cache";
import { z } from "zod";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { removePackage, updatePackage } from "@/lib/dashboard/packages";
import { prisma } from "@/lib/prisma";
import { packageSchema } from "@/lib/validation/dashboard";

export const PUT = route({ auth: "staff", permission: "canManageProducts", schema: packageSchema }, async ({ params, input, user, ip }) => updatePackage(params.id, input, user, ip));

/** Quick switches from the table. */
export const PATCH = route({ auth: "staff", permission: "canManageProducts", schema: z.object({ visible: z.boolean().optional(), restore: z.literal(true).optional() }) }, async ({ params, input, user, ip }) => {
  const data = input.restore ? { archivedAt: null } : { visible: input.visible };
  await prisma.$transaction([prisma.package.update({ where: { id: params.id }, data }), audit({ actor: user, action: input.restore ? "package.restored" : "package.visibility", entity: "Package", entityId: params.id, after: data, ip })]);
  revalidateTag("packages");
});
export const DELETE = route({ auth: "staff", permission: "canManageProducts" }, async ({ params, user, ip }) => removePackage(params.id, user, ip));
