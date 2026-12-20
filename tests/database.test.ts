import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * Runs the real code against a real MySQL or MariaDB. It writes, so it needs an empty
 * database of its own and is skipped without one:
 *   TEST_DATABASE_URL="mysql://root@127.0.0.1:3306/onyx_test" npx vitest run tests/database.test.ts
 * Put the tables in first with `npx prisma migrate deploy`.
 */
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: () => {} }));
vi.mock("@/lib/auth", () => ({ discordLoginEnabled: () => false }));
vi.mock("@/lib/effects", () => ({ runEffects: async () => {} }));

const tag = `t${Date.now().toString(36)}`;
let n = 0;
const uid = () => `${tag}${++n}`;

describe.skipIf(!url)("on a real database", async () => {
  if (!url) return;
  const { prisma } = await import("@/lib/prisma");
  const { processWebhook } = await import("@/lib/subscriptions/service");
  const { submitCarRequest, moveCarRequest } = await import("@/lib/car-requests");
  const { submitApplication } = await import("@/lib/applications");
  const { nextNumber } = await import("@/lib/invoices");
  const { getRevenue } = await import("@/lib/dashboard/overview");
  const { loadPage } = await import("@/lib/dashboard/tables");
  const { duplicateField } = await import("@/lib/api");

  const person = (over: object = {}) => prisma.user.create({ data: { name: `Player ${uid()}`, email: `${uid()}@onyx.test`, ...over } });
  let pkg: Awaited<ReturnType<typeof prisma.package.create>>;
  beforeAll(async () => { pkg = await prisma.package.create({ data: { slug: uid(), name: "Test tier", subtitle: "", entitlementText: "", priceCents: 33000, carsPerMonth: 1, visible: false } }); });
  afterAll(() => prisma.$disconnect());

  const order = async (over: object = {}) => {
    const user = await person(), reference = uid();
    await prisma.order.create({ data: { reference, userId: user.id, packageId: pkg.id, amountCents: 33000, recurringAmountCents: 33000, provider: "mock", termsAcceptedAt: new Date(), ...over } });
    return { user, reference };
  };
  const paid = (reference: string, id = uid(), paymentRef = uid()) => processWebhook("mock", { id, type: "payment.succeeded", reference, paymentRef, amountCents: 33000, raw: { note: "R330 betaal 🎉" } });
  const fails = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { return e as Error & { code?: string; meta?: { target?: unknown } }; } };

  it("handles one payment once when the same notice arrives eight times together", async () => {
    const { user, reference } = await order(), id = uid(), ref = uid();
    const out = await Promise.all(Array.from({ length: 8 }, () => paid(reference, id, ref)));
    expect(out.filter((r) => r.status === "processed")).toHaveLength(1);
    expect(out.filter((r) => r.status === "duplicate")).toHaveLength(7);
    const where = { userId: user.id };
    expect([await prisma.subscription.count({ where }), await prisma.payment.count({ where }), await prisma.invoice.count({ where })]).toEqual([1, 1, 1]);
  });

  it("handles one payment once under different notice numbers", async () => {
    const { user, reference } = await order(), ref = uid();
    await Promise.all(Array.from({ length: 6 }, () => paid(reference, uid(), ref)));
    const where = { userId: user.id };
    expect([await prisma.subscription.count({ where }), await prisma.payment.count({ where }), await prisma.invoice.count({ where })]).toEqual([1, 1, 1]);
  });

  it("numbers invoices without gaps or repeats when many people pay together", async () => {
    const orders = await Promise.all(Array.from({ length: 12 }, () => order()));
    const before = (await prisma.counter.findUnique({ where: { key: "invoice" } }))?.value ?? 0;
    expect((await Promise.all(orders.map((o) => paid(o.reference)))).every((r) => r.status === "processed")).toBe(true);
    const numbers = (await prisma.invoice.findMany({ where: { userId: { in: orders.map((o) => o.user.id) } }, select: { number: true } })).map((i) => Number(i.number.match(/\d+$/)![0])).sort((a, b) => a - b);
    expect(numbers).toEqual(Array.from({ length: 12 }, (_, i) => before + i + 1));
    const tickets = await Promise.all(Array.from({ length: 10 }, () => prisma.$transaction((tx) => nextNumber("ticket", tx))));
    expect(new Set(tickets).size).toBe(10);
  });

  it("gives the last car request to one person's click only, and gives it back on a rejection", async () => {
    const { user, reference } = await order();
    await paid(reference);
    const out = await Promise.allSettled(Array.from({ length: 5 }, (_, i) => submitCarRequest(user, { carName: `Golf ${i}`, imageUrls: [] })));
    expect(out.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const req = await prisma.carRequest.findFirstOrThrow({ where: { userId: user.id } });
    expect(req.imageUrls).toEqual([]);
    await moveCarRequest(req.id, "REJECTED", { actor: user });
    expect((await prisma.subscription.findFirstOrThrow({ where: { userId: user.id } })).carsUsed).toBe(0);
  });

  it("keeps one open application per player", async () => {
    const user = await person();
    const answers = { discord: "x", characterName: "Sipho Test", age: 20, hours: 1, foundUs: "" } as never;
    const out = await Promise.allSettled(Array.from({ length: 5 }, () => submitApplication(user, answers)));
    expect(out.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    // The database refuses a second one even when the code's own check is skipped.
    expect((await fails(prisma.whitelistApplication.create({ data: { userId: user.id, answers: {} } })))?.code).toBe("P2002");
    await prisma.whitelistApplication.updateMany({ where: { userId: user.id }, data: { status: "DENIED" } });
    expect(await fails(prisma.whitelistApplication.create({ data: { userId: user.id, answers: {} } }))).toBeNull();
  });

  it("never lets the audit log change, and keeps it when a user goes", async () => {
    const user = await person();
    const row = await prisma.auditLog.create({ data: { actorId: user.id, actorName: "Kept", action: "test", entity: "Test", before: { a: [1, "é"] } } });
    expect((await fails(prisma.auditLog.update({ where: { id: row.id }, data: { action: "changed" } })))?.message).toMatch(/append-only/);
    expect((await fails(prisma.auditLog.delete({ where: { id: row.id } })))?.message).toMatch(/append-only/);
    await prisma.user.delete({ where: { id: user.id } });
    expect(await prisma.auditLog.findUnique({ where: { id: row.id } })).toMatchObject({ actorId: null, actorName: "Kept", action: "test", before: { a: [1, "é"] } });
  });

  it("fits the longest text every form allows", async () => {
    const full = (len: number) => "🚗".repeat(len / 2);
    const user = await person({ email: `${"a".repeat(180)}${uid()}@onyx.test`, banReason: full(300), staffNotes: full(4000), image: `https://cdn.test/${"i".repeat(400)}` });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).staffNotes).toBe(full(4000));
    const cat = await prisma.newsCategory.create({ data: { name: "c", slug: uid() } }), html = "é".repeat(200_000);
    const post = await prisma.newsPost.create({ data: { title: full(120), slug: uid(), excerpt: full(300), contentHtml: html, categoryId: cat.id, tags: ["cars", "braai"] } });
    const saved = await prisma.newsPost.findUniqueOrThrow({ where: { id: post.id } });
    expect([saved.contentHtml === html, saved.tags]).toEqual([true, ["cars", "braai"]]);
    await prisma.feature.create({ data: { title: full(60), body: full(600), visible: false } });
    await prisma.faq.create({ data: { section: "x", question: full(160), answer: full(2000), visible: false } });
    const rc = await prisma.ruleCategory.create({ data: { title: "r", slug: uid(), intro: full(200) } });
    await prisma.rule.create({ data: { categoryId: rc.id, title: full(120), body: full(4000), published: false } });
    await prisma.staffMember.create({ data: { name: full(60), roleTitle: full(60), bio: full(400), visible: false } });
    await prisma.package.update({ where: { id: pkg.id }, data: { description: full(1000), entitlementText: full(160) } });
    await prisma.galleryItem.create({ data: { title: full(80), imageUrl: "/photos/x.webp", rejectNote: full(500) } });
    await prisma.ticket.create({ data: { number: 900_000 + Math.floor(Math.random() * 1e6), accessToken: uid(), guestEmail: `${"g".repeat(180)}@onyx.test`, category: "Other", subject: full(120), messages: { create: { authorName: full(80), body: full(5000) } } } });
    const story = { backstory: full(12_000), scenario1: full(6000) };
    await prisma.whitelistApplication.create({ data: { userId: user.id, answers: story, reviewNote: full(2000), staffNotes: full(4000) } });
    expect((await prisma.whitelistApplication.findFirstOrThrow({ where: { userId: user.id } })).answers).toEqual(story);
  });

  it("tells accents and capitals apart where it matters, and ignores capitals in search", async () => {
    const key = uid(), a = await person({ email: `jose${key}@onyx.test`, name: `Thabo ${key}` }), b = await person({ email: `josé${key}@onyx.test` });
    expect((await prisma.user.findUnique({ where: { email: `josé${key}@onyx.test` } }))?.id).toBe(b.id);
    const twice = await fails(person({ email: a.email }));
    expect([twice?.code, duplicateField(twice?.meta?.target)]).toEqual(["P2002", "email"]);
    for (const q of [`THABO ${key}`, `thabo ${key.toUpperCase()}`, `JOSE${key}@ONYX`]) expect((await loadPage("players", { q })).rows.map((r) => r.id)).toEqual([a.id]);
  });

  it("sees what other requests just saved, undoes a failed transaction, and lets go of rows after a crash", async () => {
    const key = uid();
    await prisma.$transaction(async (tx) => {
      expect(await tx.counter.count({ where: { key } })).toBe(0);
      await prisma.counter.create({ data: { key } });
      expect(await tx.counter.count({ where: { key } })).toBe(1);
      const [limit] = await tx.$queryRaw<{ v: bigint }[]>`SELECT @@idle_transaction_timeout AS v`;
      expect(Number(limit.v)).toBe(30);
    });
    const gone = uid();
    await expect(prisma.$transaction(async (tx) => { await tx.counter.create({ data: { key: gone } }); throw new Error("stop"); })).rejects.toThrow("stop");
    expect(await prisma.counter.count({ where: { key: gone } })).toBe(0);
  });

  it("puts revenue in the right South African month", async () => {
    const { user } = await order(), at = new Date("2026-07-31T22:30:00.123Z"), now = new Date("2026-08-15T10:00:00Z");
    const cents = async () => (await getRevenue(now)).months.slice(-2).map((m) => m.cents);
    const [july, august] = await cents();
    const pay = await prisma.payment.create({ data: { userId: user.id, provider: "mock", providerRef: uid(), amountCents: 5000, refundedCents: 1000, status: "SUCCEEDED", rawPayload: {}, createdAt: at } });
    expect(await cents()).toEqual([july, august + 4000]);
    expect((await prisma.payment.findUniqueOrThrow({ where: { id: pay.id } })).createdAt).toEqual(at);
  });
});
