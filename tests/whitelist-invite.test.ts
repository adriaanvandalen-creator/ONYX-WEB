import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({ env: { DISCORD_BOT_TOKEN: "token", DISCORD_GUILD_ID: "910000000000000001" }, discord: {} as Record<string, string>, saved: [] as object[], calls: [] as { method: string; path: string; body?: Record<string, unknown> }[], answer: (() => [200, {}]) as (method: string, path: string, body?: Record<string, unknown>) => [number, unknown] }));
vi.mock("@/lib/env", () => ({ env: s.env }));
vi.mock("@/lib/settings", () => ({ getSettings: async () => ({ discord: s.discord }) }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { update: async ({ data }: { data: object }) => { s.saved.push(data); } } } }));
const { discordWay } = await import("@/lib/whitelist-invite");

const PLAYER = "900000000000000001", ROLE = "920000000000000001";
const user = (extra: object = {}) => ({ id: "u1", discordId: PLAYER, discordInvite: null, discordInviteExpires: null, ...extra });
const made = () => s.calls.filter((c) => c.method === "POST" && c.path.endsWith("/invites"));

beforeEach(() => {
  s.env.DISCORD_BOT_TOKEN = "token"; s.saved = []; s.calls = [];
  s.discord = { inviteUrl: "https://discord.gg/public", whitelistRoleId: ROLE, inviteChannelId: "" };
  s.answer = (method, path) => path.includes("/members/") ? [404, {}] : path.endsWith("/invites") ? [200, { code: "fresh" }] : /\/guilds\/\d+$/.test(path) ? [200, { system_channel_id: "930000000000000001", rules_channel_id: null }] : [200, {}];
  vi.stubGlobal("fetch", async (url: string, init: { method: string; body?: string }) => {
    const call = { method: init.method, path: new URL(url).pathname.replace("/api/v10", ""), body: init.body ? JSON.parse(init.body) : undefined };
    s.calls.push(call);
    const [status, body] = s.answer(call.method, call.path, call.body);
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("the way into Discord for an approved player", () => {
  it("makes an invite for that account only, once, for a week, with the whitelist role", async () => {
    expect(await discordWay(user())).toEqual({ state: "invite", url: "https://discord.gg/fresh", personal: true });
    expect(made()).toEqual([expect.objectContaining({ path: "/channels/930000000000000001/invites", body: { max_age: 604800, max_uses: 1, unique: true, target_user_ids: [PLAYER], role_ids: [ROLE] } })]);
    expect(s.saved).toEqual([{ discordInvite: "https://discord.gg/fresh", discordInviteExpires: expect.any(Date) }]);
  });
  it("uses the channel from Settings when there is one", async () => {
    s.discord.inviteChannelId = "930000000000000009";
    await discordWay(user());
    expect(made()[0].path).toBe("/channels/930000000000000009/invites");
  });
  it("gives members the role and makes no invite", async () => {
    s.answer = (method) => (method === "GET" ? [200, { roles: [] }] : [204, null]);
    expect(await discordWay(user())).toEqual({ state: "member" });
    expect(s.calls.at(-1)).toMatchObject({ method: "PUT", path: `/guilds/910000000000000001/members/${PLAYER}/roles/${ROLE}` });
    expect(made()).toHaveLength(0);
  });
  it("still invites when the bot may not hand out the role", async () => {
    const normal = s.answer;
    s.answer = (m, p, b) => (p.endsWith("/invites") && b?.role_ids ? [403, {}] : normal(m, p, b));
    expect(await discordWay(user())).toMatchObject({ url: "https://discord.gg/fresh", personal: true });
    expect(made()[1].body).not.toHaveProperty("role_ids");
    expect(made()[1].body).toHaveProperty("target_user_ids", [PLAYER]);
  });
  it("keeps an open invite, and replaces one that was used or is about to run out", async () => {
    const open = user({ discordInvite: "https://discord.gg/old", discordInviteExpires: new Date(Date.now() + 86_400_000) });
    expect(await discordWay(open)).toMatchObject({ url: "https://discord.gg/old" });
    const normal = s.answer;
    s.answer = (m, p, b) => (p === "/invites/old" ? [404, {}] : normal(m, p, b));
    expect(await discordWay(open)).toMatchObject({ url: "https://discord.gg/fresh" });
    s.answer = normal;
    expect(await discordWay(user({ discordInvite: "https://discord.gg/old", discordInviteExpires: new Date(Date.now() + 60_000) }))).toMatchObject({ url: "https://discord.gg/fresh" });
  });
  it("falls back to the public link when the bot is missing or fails", async () => {
    const link = { state: "invite", url: "https://discord.gg/public", personal: false };
    s.answer = () => [403, {}];
    expect(await discordWay(user())).toEqual(link);
    s.env.DISCORD_BOT_TOKEN = "";
    expect(await discordWay(user())).toEqual(link);
    expect(await discordWay(user({ discordId: null }))).toEqual(link);
    s.discord.inviteUrl = "";
    expect(await discordWay(user())).toEqual({ state: "none" });
  });
});
