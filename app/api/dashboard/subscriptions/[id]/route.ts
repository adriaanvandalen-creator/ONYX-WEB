import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { botConfigured, removeRole, syncUserRoles } from "@/lib/discord";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { cancelSubscription, compDays, migratePrice, resendInvoice } from "@/lib/subscriptions/service";
import { subscriptionActionSchema } from "@/lib/validation/dashboard";

export const POST = route({ auth: "staff", permission: "canManageSubscriptions", schema: subscriptionActionSchema }, async ({ params, input, user, ip }) => {
  const id = params.id, by = { actor: user, ip };
  switch (input.action) {
    case "comp": return { until: (await compDays(id, input.days, { reason: input.reason, ...by })).toISOString() };
    case "cancel": await cancelSubscription(id, { reason: input.reason, ...by }); return;
    case "end": await cancelSubscription(id, { reason: input.reason, immediately: true, ...by }); return;
    case "migrate": await migratePrice(id, by); return;
    case "resend-invoice": {
      const inv = await prisma.invoice.findFirst({ where: { subscriptionId: id }, orderBy: { issuedAt: "desc" } });
      if (!inv) throw new AppError("NOT_FOUND", "This subscription has no invoice yet.");
      return { number: await resendInvoice(inv.id) };
    }
    default: {
      const sub = await prisma.subscription.findUnique({ where: { id }, include: { user: true, package: true } });
      if (!sub) throw new AppError("NOT_FOUND", "Subscription not found.");
      if (!botConfigured()) throw new AppError("UNAVAILABLE", "Add the Discord bot token first. See Settings.");
      if (input.action === "sync-role") {
        const r = await syncUserRoles(sub.userId);
        if (r === "not-in-server") throw new AppError("CONFLICT", "This player is not in the Discord server.");
      } else {
        if (!sub.user.discordId || !sub.package.discordRoleId) throw new AppError("CONFLICT", "This package has no Discord role.");
        await removeRole(sub.user.discordId, sub.package.discordRoleId);
        await prisma.subscription.update({ where: { id }, data: { roleAssigned: false } });
      }
      await audit({ actor: user, action: input.action === "sync-role" ? "subscription.role_added" : "subscription.role_removed", entity: "Subscription", entityId: id, ip });
    }
  }
});
