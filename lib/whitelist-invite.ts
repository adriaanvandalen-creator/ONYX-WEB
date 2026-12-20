import "server-only";
import type { User } from "@prisma/client";
import { assignRole, botConfigured, createInvite, inviteWorks, isMember } from "./discord";
import { prisma } from "./prisma";
import { getSettings } from "./settings";

export type DiscordWay = { state: "member" } | { state: "invite"; url: string; personal: boolean } | { state: "none" };

/**
 * How an approved player gets into the Discord server. Members get the whitelist
 * role straight away. Others get a personal invite, the same one until it was
 * used or ran out. Without a working bot it falls back to the link in Settings.
 */
export async function discordWay(user: Pick<User, "id" | "discordId" | "discordInvite" | "discordInviteExpires">): Promise<DiscordWay> {
  const { inviteUrl, whitelistRoleId } = (await getSettings()).discord;
  if (botConfigured() && user.discordId) {
    try {
      if (await isMember(user.discordId)) {
        if (whitelistRoleId) await assignRole(user.discordId, whitelistRoleId).catch((e: Error) => console.error(JSON.stringify({ level: "error", effect: "discord.whitelist", message: e.message })));
        return { state: "member" };
      }
      const open = user.discordInvite && user.discordInviteExpires && user.discordInviteExpires.getTime() > Date.now() + 3600_000;
      if (open && (await inviteWorks(user.discordInvite!))) return { state: "invite", url: user.discordInvite!, personal: true };
      const { url, expires } = await createInvite(user.discordId);
      await prisma.user.update({ where: { id: user.id }, data: { discordInvite: url, discordInviteExpires: expires } });
      return { state: "invite", url, personal: true };
    } catch (e) {
      console.error(JSON.stringify({ level: "error", effect: "discord.invite", message: (e as Error).message }));
    }
  }
  return inviteUrl ? { state: "invite", url: inviteUrl, personal: false } : { state: "none" };
}
