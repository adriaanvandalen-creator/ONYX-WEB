import type { Role } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACCESS_GROUPS, DEFAULT_PERMISSIONS, PERMISSION_KEYS, can, canAssignRole, canUser, cleanAccess } from "@/lib/permissions";

const state = vi.hoisted(() => ({ session: null as null | { user: { id: string; role: string } }, user: null as null | object, rows: [] as object[] }));
vi.mock("@/lib/auth", () => ({ auth: async () => state.session }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: async () => state.user }, permission: { findMany: async () => state.rows } } }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`redirect ${to}`); } }));
const { assertStaff, requireStaff } = await import("@/lib/session");

describe("can", () => {
  it("lets owners do everything, whatever is stored", () => { for (const key of PERMISSION_KEYS) expect(can("OWNER", key, [{ role: "OWNER", key, allowed: false }])).toBe(true); });
  it("lets players do nothing, whatever is stored", () => { for (const key of PERMISSION_KEYS) expect(can("PLAYER", key, [{ role: "PLAYER", key, allowed: true }])).toBe(false); });
  it("uses the defaults until an owner changes them", () => {
    expect(can("SUPPORT", "canHandleTickets", [])).toBe(true);
    expect(can("SUPPORT", "canRefund", [])).toBe(false);
    expect(can("SUPPORT", "canRefund", [{ role: "SUPPORT", key: "canRefund", allowed: true }])).toBe(true);
    expect(can("SUPPORT", "canHandleTickets", [{ role: "SUPPORT", key: "canHandleTickets", allowed: false }])).toBe(false);
  });
  it("does not mix up roles", () => expect(can("MODERATOR", "canRefund", [{ role: "ADMIN", key: "canRefund", allowed: true }])).toBe(false));
  it("keeps money away from everyone but owners and admins", () => { for (const r of ["MODERATOR", "SUPPORT"] as Role[]) for (const k of ["canViewRevenue", "canRefund", "canManageProducts", "canEditSettings"] as const) expect(DEFAULT_PERMISSIONS[r]).not.toContain(k); });
});

describe("a hand-picked list", () => {
  const who = (accessKeys: string[], role: Role = "SUPPORT") => ({ role, customAccess: true, accessKeys });
  it("opens what is ticked and nothing else, whatever the role allows", () => {
    for (const key of PERMISSION_KEYS) expect(canUser(who(["canPublishNews"]), key, [])).toBe(key === "canPublishNews");
    expect(canUser(who(["canPublishNews"]), "canHandleTickets", [{ role: "SUPPORT", key: "canHandleTickets", allowed: true }])).toBe(false);
    expect(canUser(who([], "ADMIN"), "canViewRevenue", [])).toBe(false);
  });
  it("never opens anything for a player, and never limits an owner", () => {
    expect(canUser(who(PERMISSION_KEYS, "PLAYER"), "canViewPlayers", [])).toBe(false);
    expect(canUser(who([], "OWNER"), "canRefund", [])).toBe(true);
  });
  it("is ignored while it is switched off", () => expect(canUser({ role: "SUPPORT", customAccess: false, accessKeys: ["canRefund"] }, "canRefund", [])).toBe(false));
  it("offers every permission exactly once", () => expect(ACCESS_GROUPS.flatMap((g) => g.items.map((i) => i.key)).sort()).toEqual([...PERMISSION_KEYS].sort()));
  it("adds the page an extra action needs and drops what does not exist", () => {
    expect(cleanAccess(["canRefund", "canBanUsers", "isOwner", "__proto__"])).toEqual(["canViewRevenue", "canRefund", "canViewPlayers", "canBanUsers"]);
  });
});

describe("canAssignRole", () => {
  it("stops people from promoting themselves or anyone to their own level", () => {
    expect(canAssignRole("ADMIN", "PLAYER", "ADMIN")).toBe(false);
    expect(canAssignRole("ADMIN", "ADMIN", "SUPPORT")).toBe(false);
    expect(canAssignRole("MODERATOR", "OWNER", "PLAYER")).toBe(false);
    expect(canAssignRole("ADMIN", "SUPPORT", "MODERATOR")).toBe(true);
    expect(canAssignRole("OWNER", "ADMIN", "OWNER")).toBe(true);
  });
});

describe("the check inside every handler", () => {
  const as = (tokenRole: string, dbRole: string | null, extra: object = {}) => { state.session = { user: { id: "u1", role: tokenRole } }; state.user = dbRole === null ? null : { id: "u1", role: dbRole, anonymisedAt: null, ...extra }; };
  beforeEach(() => { state.session = null; state.user = null; state.rows = []; });

  it("refuses visitors", async () => { await expect(assertStaff()).rejects.toMatchObject({ status: 401 }); });
  it("trusts the database, not the sign-in token", async () => {
    as("OWNER", "PLAYER");
    await expect(assertStaff()).rejects.toMatchObject({ status: 403 });
  });
  it("refuses staff without the permission, and admits them with it", async () => {
    as("SUPPORT", "SUPPORT");
    await expect(assertStaff("canRefund")).rejects.toMatchObject({ status: 403 });
    state.rows = [{ role: "SUPPORT", key: "canRefund", allowed: true }];
    await expect(assertStaff("canRefund")).resolves.toMatchObject({ id: "u1" });
  });
  it("follows a hand-picked list in handlers and on pages", async () => {
    as("SUPPORT", "SUPPORT", { customAccess: true, accessKeys: ["canPublishNews"] });
    await expect(assertStaff("canPublishNews")).resolves.toMatchObject({ id: "u1" });
    await expect(assertStaff("canHandleTickets")).rejects.toMatchObject({ status: 403 });
    await expect(requireStaff("canHandleTickets")).rejects.toThrow("redirect /dashboard?denied=1");
    const { allowed } = await requireStaff();
    expect([allowed("canPublishNews"), allowed("canViewPlayers")]).toEqual([true, false]);
  });
  it("refuses deleted accounts", async () => {
    as("OWNER", "OWNER", { anonymisedAt: new Date() });
    await expect(assertStaff()).rejects.toMatchObject({ status: 401 });
  });
  it("sends people away from dashboard pages", async () => {
    await expect(requireStaff()).rejects.toThrow("redirect /signin");
    as("PLAYER", "PLAYER");
    await expect(requireStaff()).rejects.toThrow("redirect /");
    as("SUPPORT", "SUPPORT");
    await expect(requireStaff("canViewRevenue")).rejects.toThrow("redirect /dashboard?denied=1");
  });
});
