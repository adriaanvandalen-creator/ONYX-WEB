import type { User } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ users: [] as Record<string, unknown>[], invites: [] as Record<string, unknown>[], audit: [] as string[] }));
vi.mock("@/lib/audit", () => ({ audit: async (a: { action: string }) => { db.audit.push(a.action); } }));
vi.mock("@/lib/env", () => ({ env: { OWNER_DISCORD_IDS: ["900000000000000009"] } }));
vi.mock("@/lib/prisma", () => {
  const match = (where: object) => (row: Record<string, unknown>) => Object.entries(where).every(([k, v]) => row[k] === v);
  const client = {
    user: {
      findUnique: async ({ where }: { where: object }) => db.users.find(match(where)) ?? null,
      update: async ({ where, data }: { where: object; data: object }) => Object.assign(db.users.find(match(where))!, data),
    },
    staffInvite: {
      findUnique: async ({ where }: { where: object }) => db.invites.find(match(where)) ?? null,
      upsert: async ({ where, create, update }: { where: object; create: object; update: object }) => { const row = db.invites.find(match(where)); if (row) return Object.assign(row, update); db.invites.push({ id: `i${db.invites.length + 1}`, ...create }); return db.invites.at(-1); },
      delete: async ({ where }: { where: object }) => db.invites.splice(db.invites.findIndex(match(where)), 1)[0],
    },
    $transaction: async (x: unknown): Promise<unknown> => (typeof x === "function" ? x(client) : Promise.all(x as Promise<unknown>[])),
  };
  return { prisma: client };
});
const { addStaff, claimStaffInvite, setAccess } = await import("@/lib/team");
const { prisma } = await import("@/lib/prisma");

const person = (id: string, role: string, extra: object = {}) => ({ id, role, name: id, email: `${id}@onyx.test`, discordId: null, customAccess: false, accessKeys: [], anonymisedAt: null, ...extra });
const get = (id: string) => db.users.find((u) => u.id === id) as unknown as User;
const custom = (...keys: string[]) => ({ access: "CUSTOM" as const, keys });
const NEW = "900000000000000003";

beforeEach(() => {
  db.users = [person("owner", "OWNER"), person("admin", "ADMIN"), person("pat", "PLAYER", { discordId: "900000000000000001" }), person("listed", "OWNER", { discordId: "900000000000000009" })];
  db.invites = []; db.audit = [];
});

describe("staff access", () => {
  it("is for owners only", async () => {
    for (const id of ["admin", "pat"]) {
      await expect(addStaff(get(id), { who: "900000000000000001", label: "", ...custom("canPublishNews") })).rejects.toMatchObject({ status: 403 });
      await expect(setAccess(get(id), "pat", { access: "OWNER", keys: [] })).rejects.toMatchObject({ status: 403 });
      await expect(setAccess(get(id), "owner", null)).rejects.toMatchObject({ status: 403 });
    }
    expect(get("pat").role).toBe("PLAYER");
  });
  it("gives somebody with an account exactly the ticked pages, and takes them back", async () => {
    expect(await addStaff(get("owner"), { who: "900000000000000001", label: "", ...custom("canRefund", "nonsense") })).toBe("added");
    expect(get("pat")).toMatchObject({ role: "SUPPORT", customAccess: true, accessKeys: ["canViewRevenue", "canRefund"] });
    await setAccess(get("owner"), "pat", null);
    expect(get("pat")).toMatchObject({ role: "PLAYER", customAccess: false, accessKeys: [] });
    expect(db.audit).toEqual(["staff.access", "staff.removed"]);
  });
  it("clears the list when somebody gets a normal role", async () => {
    await setAccess(get("owner"), "pat", custom("canPublishNews"));
    await setAccess(get("owner"), "pat", { access: "MODERATOR", keys: ["canRefund"] });
    expect(get("pat")).toMatchObject({ role: "MODERATOR", customAccess: false, accessKeys: [] });
  });
  it("asks for at least one page", async () => { await expect(setAccess(get("owner"), "pat", custom("nonsense"))).rejects.toMatchObject({ fields: { keys: expect.any(String) } }); });
  it("stops owners from changing themselves or an owner the server lists", async () => {
    await expect(setAccess(get("owner"), "owner", null)).rejects.toMatchObject({ status: 409 });
    await expect(setAccess(get("owner"), "listed", null)).rejects.toMatchObject({ status: 409 });
  });
  it("keeps access for a Discord ID that has not signed in, and hands it over once", async () => {
    expect(await addStaff(get("owner"), { who: NEW, label: "Sam", ...custom("canHandleTickets") })).toBe("waiting");
    db.users.push(person("sam", "PLAYER", { discordId: NEW }));
    await claimStaffInvite(prisma as never, get("sam"), NEW);
    expect(get("sam")).toMatchObject({ role: "SUPPORT", customAccess: true, accessKeys: ["canHandleTickets"] });
    expect(db.invites).toHaveLength(0);
    await setAccess(get("owner"), "sam", null);
    await claimStaffInvite(prisma as never, get("sam"), NEW);
    expect(get("sam").role).toBe("PLAYER");
  });
  it("never lowers an owner through a waiting entry", async () => {
    db.invites.push({ id: "i1", discordId: "900000000000000009", role: "SUPPORT", customAccess: true, accessKeys: ["canPublishNews"] });
    await claimStaffInvite(prisma as never, get("listed"), "900000000000000009");
    expect(get("listed").role).toBe("OWNER");
  });
  it("does not guess who an unknown email is", async () => { await expect(addStaff(get("owner"), { who: "nobody@onyx.test", label: "", ...custom("canPublishNews") })).rejects.toMatchObject({ fields: { who: expect.any(String) } }); });
});
