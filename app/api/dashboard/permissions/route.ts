import { revalidateTag } from "next/cache";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { PERMISSION_KEYS, type PermissionKey } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { permissionSchema } from "@/lib/validation/dashboard";

/** Owners only, so nobody can hand themselves more access. */
export const PUT = route({ auth: "staff", permission: "canEditSettings", schema: permissionSchema }, async ({ input, user, ip }) => {
  if (user.role !== "OWNER") throw new AppError("FORBIDDEN", "Only an owner can change permissions.");
  if (!PERMISSION_KEYS.includes(input.key as PermissionKey)) throw new AppError("VALIDATION", "Unknown permission.");
  const { role, key, allowed } = input;
  await prisma.$transaction([
    prisma.permission.upsert({ where: { role_key: { role, key } }, create: { role, key, allowed }, update: { allowed } }),
    audit({ actor: user, action: "permission.changed", entity: "Permission", entityId: `${role}.${key}`, after: { allowed }, ip }),
  ]);
  revalidateTag("permissions");
});
