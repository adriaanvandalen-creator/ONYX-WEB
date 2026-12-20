import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { canAssignRole, type PermissionKey } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { eraseUser } from "@/lib/privacy";
import { hasPermission } from "@/lib/session";
import { playerActionSchema } from "@/lib/validation/dashboard";

export const POST = route({ auth: "staff", permission: "canViewPlayers", schema: playerActionSchema }, async ({ params, input, user, ip }) => {
  const need = async (k: PermissionKey) => { if (!(await hasPermission(user, k))) throw new AppError("FORBIDDEN", "You do not have access to that."); };
  const target = await prisma.user.findUnique({ where: { id: params.id } });
  if (!target || target.anonymisedAt) throw new AppError("NOT_FOUND", "Player not found.");
  const save = async (action: string, data: object, before: object) => {
    await prisma.$transaction([prisma.user.update({ where: { id: target.id }, data }), audit({ actor: user, action, entity: "User", entityId: target.id, before, after: data, ip })]);
  };
  switch (input.action) {
    case "ban":
      await need("canBanUsers");
      if (target.role !== "PLAYER") throw new AppError("CONFLICT", "Staff cannot be banned from the store. Change their role first.");
      return save("player.banned", { bannedFromStore: true, banReason: input.reason }, { bannedFromStore: target.bannedFromStore });
    case "unban": await need("canBanUsers"); return save("player.unbanned", { bannedFromStore: false, banReason: null }, { bannedFromStore: true, banReason: target.banReason });
    case "unlink": await need("canBanUsers"); return save("player.unlinked", { licenseId: null, steamHex: null, fivemIdentifier: null }, { licenseId: target.licenseId, steamHex: target.steamHex, fivemIdentifier: target.fivemIdentifier });
    case "notes": return save("player.notes", { staffNotes: input.notes || null }, { staffNotes: target.staffNotes });
    case "whitelist": await need("canReviewApplications"); return save("player.whitelist", { whitelisted: input.whitelisted }, { whitelisted: target.whitelisted });
    case "role": {
      await need("canEditSettings");
      if (target.id === user.id) throw new AppError("CONFLICT", "You cannot change your own role.");
      if (!canAssignRole(user.role, target.role, input.role)) throw new AppError("FORBIDDEN", "You can only change roles below your own.");
      // A hand-picked list is an owner's decision, so only an owner may replace it.
      if (target.customAccess && user.role !== "OWNER") throw new AppError("FORBIDDEN", "An owner chose what this person may open. Ask an owner to change it.");
      return save("player.role", { role: input.role, customAccess: false, accessKeys: [] }, { role: target.role, customAccess: target.customAccess, accessKeys: target.accessKeys });
    }
    case "erase":
      if (user.role !== "OWNER") throw new AppError("FORBIDDEN", "Only an owner can delete an account.");
      return eraseUser(target.id, user, ip);
  }
});
