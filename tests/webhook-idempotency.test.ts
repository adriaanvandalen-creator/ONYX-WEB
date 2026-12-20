import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WebhookEvent } from "@/lib/payments";

/** A small stand-in for the database: unique event IDs, and transactions that undo everything on an error. */
const fake = vi.hoisted(() => {
  type Row = Record<string, unknown>;
  const empty = () => ({ events: [] as Row[], orders: [] as Row[], subs: [] as Row[], payments: [] as Row[], invoices: [] as Row[], audits: [] as Row[], promoUses: 0 });
  return { db: empty(), reset() { this.db = empty(); }, effects: [] as string[], failInvoice: false, n: 0 };
});

const USER = { id: "u1", name: "Thabo", discordTag: "thabo", email: "thabo@example.com" };
const PKG = { id: "p1", name: "VVIP", slug: "vvip", subtitle: "", priceCents: 33000, interval: "MONTHLY", carsPerMonth: 1, walkInMlo: true, crownStyle: "SILVER" };

vi.mock("@/lib/prisma", () => {
  const key = (w: { provider_providerRef: { providerRef: string } }) => w.provider_providerRef.providerRef;
  const full = (s: Record<string, unknown> | undefined) => (s ? { ...s, package: PKG, user: USER } : null);
  const tx = {
    $queryRaw: async () => [],
    webhookEvent: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        if (fake.db.events.some((e) => e.provider === data.provider && e.providerEventId === data.providerEventId)) throw new Prisma.PrismaClientKnownRequestError("Unique constraint", { code: "P2002", clientVersion: "test", meta: { target: ["provider", "providerEventId"] } });
        const row = { ...data, id: `e${++fake.n}` }; fake.db.events.push(row); return row;
      },
      update: async ({ where, data }: { where: { id: string }; data: object }) => Object.assign(fake.db.events.find((e) => e.id === where.id)!, data),
    },
    order: {
      findUnique: async ({ where }: { where: { reference: string } }) => { const o = fake.db.orders.find((x) => x.reference === where.reference); return o ? { ...o, package: PKG, user: USER, subscription: full(fake.db.subs.find((s) => s.id === o.subscriptionId)) } : null; },
      update: async ({ where, data }: { where: { id: string }; data: object }) => Object.assign(fake.db.orders.find((o) => o.id === where.id)!, data),
    },
    payment: {
      findUnique: async ({ where }: { where: never }) => fake.db.payments.find((p) => p.providerRef === key(where)) ?? null,
      upsert: async ({ where, create, update }: { where: never; create: object; update: object }) => { const p = fake.db.payments.find((x) => x.providerRef === key(where)); if (p) return Object.assign(p, update); const row = { ...create, id: `pay${++fake.n}` }; fake.db.payments.push(row); return row; },
    },
    subscription: {
      findMany: async () => fake.db.subs.filter((s) => s.status === "ACTIVE" || s.status === "PAST_DUE").map(full),
      findFirst: async ({ where }: { where: { providerSubscriptionId: string } }) => full(fake.db.subs.find((s) => s.providerSubscriptionId === where.providerSubscriptionId)),
      findUniqueOrThrow: async ({ where }: { where: { id: string } }) => full(fake.db.subs.find((s) => s.id === where.id)),
      create: async ({ data }: { data: object }) => { const row = { carsUsed: 0, endedAt: null, cancelAtPeriodEnd: false, ...data, id: `s${++fake.n}` }; fake.db.subs.push(row); return full(row); },
      update: async ({ where, data }: { where: { id: string }; data: object }) => full(Object.assign(fake.db.subs.find((s) => s.id === where.id)!, data)),
    },
    promoCode: { update: async () => { fake.db.promoUses++; } },
  };
  return {
    prisma: {
      ...tx,
      $transaction: async (fn: (t: typeof tx) => Promise<unknown>) => { const before = structuredClone(fake.db); try { return await fn(tx); } catch (e) { fake.db = before; throw e; } },
    },
  };
});
vi.mock("@/lib/settings", () => ({ getSettings: async () => ({ billing: { vatEnabled: false, vatRate: 15 }, discord: {} }) }));
vi.mock("@/lib/effects", () => ({ runEffects: async (list: { name: string }[]) => { fake.effects.push(...list.map((e) => e.name)); } }));
vi.mock("@/lib/audit", () => ({ audit: async (a: object) => { fake.db.audits.push(a as Record<string, unknown>); } }));
vi.mock("@/lib/invoices", () => ({
  createInvoice: async (_tx: unknown, input: { paymentId: string }) => { if (fake.failInvoice) throw new Error("database went away"); const row = { id: `i${++fake.n}`, ...input }; fake.db.invoices.push(row); return row; },
  ensureInvoicePdf: async () => Buffer.from(""),
}));
vi.mock("@/lib/discord", () => ({ postEmbed: async () => true, syncUserRoles: async () => "skipped", sendDm: async () => {} }));
vi.mock("@/lib/email", () => ({ sendEmail: async () => true }));
const { processWebhook } = await import("@/lib/subscriptions/service");

const paid = (over: Partial<WebhookEvent> = {}): WebhookEvent => ({ id: "evt-1", type: "payment.succeeded", reference: "ORD-1", subscriptionId: "gw-sub-1", paymentRef: "pay-1", amountCents: 33000, raw: {}, ...over });

beforeEach(() => {
  fake.reset(); fake.effects = []; fake.failInvoice = false;
  fake.db.orders.push({ id: "o1", reference: "ORD-1", provider: "payfast", status: "PENDING", userId: "u1", packageId: "p1", amountCents: 33000, recurringAmountCents: 33000, promoCodeId: "promo1", subscriptionId: null });
});

describe("payment notifications", () => {
  it("activates once, however often the gateway repeats itself", async () => {
    expect(await processWebhook("payfast", paid())).toEqual({ status: "processed" });
    const effects = fake.effects.length;
    for (let i = 0; i < 4; i++) expect(await processWebhook("payfast", paid())).toEqual({ status: "duplicate" });
    expect(fake.db).toMatchObject({ subs: [{ status: "ACTIVE", chargedAmountCents: 33000 }], promoUses: 1, orders: [{ status: "PAID" }] });
    expect([fake.db.events.length, fake.db.payments.length, fake.db.invoices.length]).toEqual([1, 1, 1]);
    expect(fake.effects).toHaveLength(effects);
  });
  it("counts one payment once, even under a new event ID", async () => {
    await processWebhook("payfast", paid());
    const end = fake.db.subs[0].currentPeriodEnd;
    await processWebhook("payfast", paid({ id: "evt-2" }));
    expect(fake.db.subs[0].currentPeriodEnd).toEqual(end);
    expect(fake.db.payments).toHaveLength(1);
  });
  it("extends by one month for each real renewal", async () => {
    await processWebhook("payfast", paid());
    const first = fake.db.subs[0].currentPeriodEnd as Date;
    const renewal = paid({ id: "evt-renew", reference: undefined, paymentRef: "pay-2" });
    await processWebhook("payfast", renewal);
    await processWebhook("payfast", renewal);
    const days = ((fake.db.subs[0].currentPeriodEnd as Date).getTime() - first.getTime()) / 86_400_000;
    expect(days).toBeGreaterThanOrEqual(28);
    expect(days).toBeLessThanOrEqual(31);
    expect(fake.db.invoices).toHaveLength(2);
  });
  it("saves nothing when it fails halfway, so the next attempt works", async () => {
    fake.failInvoice = true;
    await expect(processWebhook("payfast", paid())).rejects.toThrow("database went away");
    expect([fake.db.events.length, fake.db.subs.length, fake.db.payments.length, fake.effects.length]).toEqual([0, 0, 0, 0]);
    fake.failInvoice = false;
    expect(await processWebhook("payfast", paid())).toEqual({ status: "processed" });
    expect(fake.db.subs).toHaveLength(1);
  });
  it("activates nothing when the amount is wrong", async () => {
    expect(await processWebhook("payfast", paid({ amountCents: 500 }))).toEqual({ status: "rejected" });
    expect(fake.db.subs).toHaveLength(0);
    expect(fake.effects).toEqual(["discord.problem"]);
  });
  it("does not accept another gateway's order", async () => {
    expect(await processWebhook("mock", paid())).toEqual({ status: "rejected" });
    expect(fake.db.subs).toHaveLength(0);
  });
});
