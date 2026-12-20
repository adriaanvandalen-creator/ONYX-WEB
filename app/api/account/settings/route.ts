import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { accountSettingsSchema } from "@/lib/validation/public";

export const PATCH = route({ auth: "user", schema: accountSettingsSchema, limit: { scope: "account", max: 10, windowSeconds: 60 } }, async ({ input, user, ip }) => {
  const changed = input.email !== user.email;
  await prisma.user.update({ where: { id: user.id }, data: { ...input, ...(changed ? { emailVerified: null } : {}) } });
  await audit({ actor: user, action: "account.settings", entity: "User", entityId: user.id, before: { email: user.email, emailUpdates: user.emailUpdates, emailNews: user.emailNews }, after: input, ip });
  return { ok: true };
});
