import "server-only";
import { env } from "../env";
import { prisma } from "../prisma";
import { getSettings } from "../settings";
import { isEntitled } from "../subscriptions/logic";

const API = "https://discord.com/api/v10";
const VIOLET = 0xa855f7;

export const botConfigured = () => Boolean(env.DISCORD_BOT_TOKEN && env.DISCORD_GUILD_ID);

class DiscordError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function call<T = unknown>(method: string, path: string, body?: unknown, reason?: string, attempt = 0): Promise<T | null> {
  const res = await fetch(API + path, {
    method,
    headers: { authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, ...(body ? { "content-type": "application/json" } : {}), ...(reason ? { "x-audit-log-reason": encodeURIComponent(reason) } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 429 && attempt < 3) {
    const { retry_after = 1 } = (await res.json().catch(() => ({}))) as { retry_after?: number };
    await new Promise((r) => setTimeout(r, Math.min(retry_after, 10) * 1000 + 100));
    return call(method, path, body, reason, attempt + 1);
  }
  if (!res.ok) throw new DiscordError(res.status, `Discord ${method} ${path.replace(/\d{15,}/g, ":id")} failed with ${res.status}`);
  return res.status === 204 ? null : ((await res.json()) as T);
}

export async function assignRole(discordId: string, roleId: string) {
  await call("PUT", `/guilds/${env.DISCORD_GUILD_ID}/members/${discordId}/roles/${roleId}`, undefined, "ONYX RP subscription");
}
export async function removeRole(discordId: string, roleId: string) {
  await call("DELETE", `/guilds/${env.DISCORD_GUILD_ID}/members/${discordId}/roles/${roleId}`, undefined, "ONYX RP subscription ended");
}

/**
 * Makes a player's package roles match their subscriptions, adding and removing
 * as needed. Safe to run any number of times; every flow and the nightly job use it.
 */
export async function syncUserRoles(userId: string): Promise<"synced" | "skipped" | "not-in-server"> {
  if (!botConfigured()) return "skipped";
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { subscriptions: { include: { package: true } } } });
  if (!user?.discordId) return "skipped";
  const managed = new Set((await prisma.package.findMany({ where: { discordRoleId: { not: null } }, select: { discordRoleId: true } })).map((p) => p.discordRoleId!));
  const now = new Date();
  const entitled = user.subscriptions.filter((s) => isEntitled(s, now));
  const wanted = new Set(entitled.map((s) => s.package.discordRoleId).filter((r): r is string => Boolean(r)));
  let member: { roles: string[] } | null;
  try {
    member = await call<{ roles: string[] }>("GET", `/guilds/${env.DISCORD_GUILD_ID}/members/${user.discordId}`);
  } catch (e) {
    if (e instanceof DiscordError && e.status === 404) {
      await prisma.subscription.updateMany({ where: { userId }, data: { roleAssigned: false } });
      return "not-in-server";
    }
    throw e;
  }
  const has = new Set(member?.roles ?? []);
  // Only ever added here. Players may have the whitelist role from before this website.
  const { whitelistRoleId } = (await getSettings()).discord;
  if (user.whitelisted && whitelistRoleId && !has.has(whitelistRoleId)) await assignRole(user.discordId, whitelistRoleId);
  for (const r of wanted) if (!has.has(r)) await assignRole(user.discordId, r);
  for (const r of managed) if (has.has(r) && !wanted.has(r)) await removeRole(user.discordId, r);
  const ids = entitled.filter((s) => s.package.discordRoleId).map((s) => s.id);
  await prisma.subscription.updateMany({ where: { userId, id: { in: ids } }, data: { roleAssigned: true } });
  await prisma.subscription.updateMany({ where: { userId, id: { notIn: ids } }, data: { roleAssigned: false } });
  return "synced";
}

const WEEK = 7 * 86_400;

/** Whether this Discord account is in the server already. */
export async function isMember(discordId: string) {
  try {
    await call("GET", `/guilds/${env.DISCORD_GUILD_ID}/members/${discordId}`);
    return true;
  } catch (e) {
    if (e instanceof DiscordError && e.status === 404) return false;
    throw e;
  }
}

/** The channel in Settings, or else the server's own welcome channel, rules channel or first text channel. */
async function inviteChannel() {
  const { inviteChannelId } = (await getSettings()).discord;
  if (inviteChannelId) return inviteChannelId;
  const guild = await call<{ system_channel_id: string | null; rules_channel_id: string | null }>("GET", `/guilds/${env.DISCORD_GUILD_ID}`);
  if (guild?.system_channel_id || guild?.rules_channel_id) return (guild.system_channel_id ?? guild.rules_channel_id)!;
  const channels = await call<{ id: string; type: number; position: number }[]>("GET", `/guilds/${env.DISCORD_GUILD_ID}/channels`);
  const first = channels?.filter((c) => c.type === 0).sort((a, b) => a.position - b.position)[0];
  if (!first) throw new Error("The Discord server has no text channel to invite people to.");
  return first.id;
}

/** An invite that works once, for a week, only for this account. Joining with it also gives the whitelist role. */
export async function createInvite(discordId: string) {
  const channel = await inviteChannel(), { whitelistRoleId } = (await getSettings()).discord;
  const make = (extra: object) => call<{ code: string }>("POST", `/channels/${channel}/invites`, { max_age: WEEK, max_uses: 1, unique: true, target_user_ids: [discordId], ...extra }, "ONYX RP whitelist");
  let invite: { code: string } | null;
  try {
    invite = await make(whitelistRoleId ? { role_ids: [whitelistRoleId] } : {});
  } catch (e) {
    // The bot may invite people but not hand out this role. Getting them in matters more.
    if (!whitelistRoleId || !(e instanceof DiscordError) || ![400, 403].includes(e.status)) throw e;
    invite = await make({});
  }
  return { url: `https://discord.gg/${invite!.code}`, expires: new Date(Date.now() + WEEK * 1000) };
}

/** False once an invite was used, has run out or was taken back. */
export async function inviteWorks(url: string) {
  try {
    await call("GET", `/invites/${url.split("/").pop()}`);
    return true;
  } catch (e) {
    if (e instanceof DiscordError && e.status === 404) return false;
    throw e;
  }
}

export interface Embed {
  title: string;
  description?: string;
  fields?: { name: string; value: string; inline?: boolean }[];
  url?: string;
  color?: number;
}

/** Player text goes into embeds, so strip markdown links and mass mentions, and trim to Discord's limits. */
const clean = (s: string, max: number) => {
  const t = s.replace(/@(everyone|here)/g, "@\u200b$1").replace(/([[\]()`*_~|>])/g, "\\$1");
  return (t.length > max ? `${t.slice(0, max - 1)}…` : t) || "-";
};

/** Posts to a webhook when one is set, otherwise through the bot. Returns false when neither is configured. */
export async function postEmbed(channel: "supporters" | "staff", embed: Embed): Promise<boolean> {
  const { discord } = await getSettings();
  const hook = channel === "supporters" ? discord.supportersWebhookUrl : discord.staffWebhookUrl;
  const channelId = channel === "supporters" ? discord.supportersChannelId : discord.staffChannelId;
  const payload = {
    allowed_mentions: { parse: [] },
    embeds: [
      {
        color: embed.color ?? VIOLET,
        title: clean(embed.title, 200),
        url: embed.url,
        description: embed.description && clean(embed.description, 1500),
        fields: embed.fields?.slice(0, 12).map((f) => ({ name: clean(f.name, 100), value: clean(f.value, 900), inline: f.inline ?? true })),
        footer: { text: "ONYX RP · Be Royal..." },
        timestamp: new Date().toISOString(),
      },
    ],
  };
  if (hook) {
    const res = await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "ONYX RP", ...payload }), signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`Discord webhook failed with ${res.status}`);
    return true;
  }
  if (channelId && env.DISCORD_BOT_TOKEN) {
    await call("POST", `/channels/${channelId}/messages`, payload);
    return true;
  }
  return false;
}

/** Direct message. Players can have DMs closed, so failure is normal and never fatal. */
export async function sendDm(discordId: string | null | undefined, embed: Embed, content?: string) {
  if (!env.DISCORD_BOT_TOKEN || !discordId) return false;
  try {
    const dm = await call<{ id: string }>("POST", "/users/@me/channels", { recipient_id: discordId });
    await call("POST", `/channels/${dm!.id}/messages`, { content, allowed_mentions: { parse: [] }, embeds: [{ color: VIOLET, title: clean(embed.title, 200), description: embed.description && clean(embed.description, 1500), url: embed.url }] });
    return true;
  } catch {
    return false;
  }
}
