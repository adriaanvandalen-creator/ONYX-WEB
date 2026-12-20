import { describe, expect, it } from "vitest";
import { CAR_TRANSITIONS, addMonths, allowanceDelta, allowanceReset, applyPromo, buildEntitlement, firstPeriod, isEntitled, renewPeriod, vatBreakdown, type EntitlementSource, type PromoLike } from "@/lib/subscriptions/logic";

const d = (s: string) => new Date(s);
const now = d("2026-06-15T10:00:00Z");
const sub = (over: Partial<EntitlementSource> = {}): EntitlementSource => ({
  status: "ACTIVE", currentPeriodEnd: d("2026-07-01T10:00:00Z"), cancelAtPeriodEnd: false, carsAllowance: 2, carsUsed: 1, allowanceResetAt: d("2026-07-01T10:00:00Z"), mloGranted: true,
  package: { name: "VVIP+", slug: "vvip-plus", priorityQueue: true }, ...over,
});

describe("entitlement", () => {
  it("describes an active subscription", () => {
    expect(buildEntitlement("license:abc123", sub(), now)).toEqual({
      identifier: "license:abc123", tier: "VVIP+", tierSlug: "vvip-plus", active: true, expiresAt: "2026-07-01T10:00:00.000Z",
      perks: { carsPerMonth: 2, carsRemaining: 1, walkInMlo: true, priorityQueue: true },
    });
  });
  it("is inactive without a subscription", () => expect(buildEntitlement("license:x", null, now)).toEqual({ active: false }));
  it.each(["CANCELLED", "EXPIRED"] as const)("is inactive when %s", (status) => expect(buildEntitlement("license:x", sub({ status }), now)).toEqual({ active: false }));
  it("never reports a negative number of cars", () => expect(buildEntitlement("license:x", sub({ carsUsed: 5 }), now)).toMatchObject({ perks: { carsRemaining: 0 } }));
  it("counts a due reset before the nightly job has run", () => expect(buildEntitlement("license:x", sub({ carsUsed: 2, allowanceResetAt: d("2026-06-15T09:00:00Z") }), now)).toMatchObject({ perks: { carsRemaining: 2 } }));
  it("allows three days of grace after a missed payment", () => {
    const late = { status: "PAST_DUE" as const, currentPeriodEnd: d("2026-06-13T10:00:00Z"), cancelAtPeriodEnd: false };
    expect(isEntitled(late, now)).toBe(true);
    expect(isEntitled(late, d("2026-06-16T10:00:00Z"))).toBe(false);
  });
  it("gives no grace after a cancellation", () => expect(isEntitled({ status: "ACTIVE", currentPeriodEnd: d("2026-06-15T09:59:00Z"), cancelAtPeriodEnd: true }, now)).toBe(false));
});

describe("allowance reset", () => {
  it("does nothing before the reset date", () => expect(allowanceReset({ allowanceResetAt: d("2026-07-01T00:00:00Z"), anchorDay: 1 }, now)).toBeNull());
  it("moves one month on when due", () => expect(allowanceReset({ allowanceResetAt: d("2026-06-15T08:00:00Z"), anchorDay: 15 }, now)).toEqual(d("2026-07-15T08:00:00Z")));
  it("catches up after months without a run", () => expect(allowanceReset({ allowanceResetAt: d("2026-01-31T08:00:00Z"), anchorDay: 31 }, now)).toEqual(d("2026-06-30T08:00:00Z")));
  it("gives a slot back when a request is declined, and takes it again when reopened", () => {
    expect(allowanceDelta("PENDING", "REJECTED", true)).toBe(-1);
    expect(allowanceDelta("APPROVED", "REJECTED", true)).toBe(-1);
    expect(allowanceDelta("REJECTED", "PENDING", true)).toBe(1);
    expect(allowanceDelta("PENDING", "APPROVED", true)).toBe(0);
  });
  it("leaves this month alone when the request is from an earlier one", () => expect(allowanceDelta("PENDING", "REJECTED", false)).toBe(0));
  it("does not let a pending car skip approval", () => expect(CAR_TRANSITIONS.PENDING).not.toContain("INSTALLED"));
});

describe("billing dates", () => {
  it("keeps the 31st through short months", () => {
    const feb = addMonths(d("2026-01-31T10:00:00Z"), 1, 31);
    expect(feb).toEqual(d("2026-02-28T10:00:00Z"));
    expect(addMonths(feb, 1, 31)).toEqual(d("2026-03-31T10:00:00Z"));
  });
  it("uses the South African calendar day", () => expect(firstPeriod(d("2026-06-30T22:30:00Z"), "MONTHLY")).toMatchObject({ anchorDay: 1, end: d("2026-07-31T22:30:00Z") }));
  it("does not shift the billing day when a payment is early or late", () => {
    const cur = { end: d("2026-06-15T10:00:00Z"), anchorDay: 15 };
    for (const paid of ["2026-06-14T10:00:00Z", "2026-06-17T10:00:00Z"]) expect(renewPeriod(cur, d(paid), "MONTHLY").end).toEqual(d("2026-07-15T10:00:00Z"));
  });
  it("starts over when a subscription lapsed for longer than a cycle", () => expect(renewPeriod({ end: d("2026-03-01T10:00:00Z"), anchorDay: 1 }, now, "MONTHLY")).toEqual({ start: now, end: d("2026-07-15T10:00:00Z"), anchorDay: 15 }));
});

describe("promo codes", () => {
  const promo = (over: Partial<PromoLike> = {}): PromoLike => ({ active: true, startsAt: null, expiresAt: null, maxUses: null, usedCount: 0, discountType: "PERCENT", discountValue: 20, duration: "FIRST_PAYMENT", packageIds: [], ...over });
  const pkg = { id: "vvip", priceCents: 33000 };
  it("discounts the first payment only", () => expect(applyPromo(promo(), pkg, now)).toEqual({ ok: true, todayCents: 26400, recurringCents: 33000, discountCents: 6600 }));
  it("can discount every payment", () => expect(applyPromo(promo({ duration: "EVERY_PAYMENT", discountType: "FIXED", discountValue: 5000 }), pkg, now)).toEqual({ ok: true, todayCents: 28000, recurringCents: 28000, discountCents: 5000 }));
  it("never goes below R5.00", () => expect(applyPromo(promo({ discountValue: 100 }), pkg, now)).toMatchObject({ todayCents: 500 }));
  it.each([[{ active: false }], [{ startsAt: d("2026-07-01T00:00:00Z") }], [{ expiresAt: now }], [{ maxUses: 5, usedCount: 5 }], [{ packageIds: ["vip"] }]])("refuses %j", (over) => expect(applyPromo(promo(over), pkg, now).ok).toBe(false));
});

describe("VAT", () => {
  it("takes VAT out of the price, not on top of it", () => expect(vatBreakdown(23000, { enabled: true, rate: 15 })).toEqual({ subtotalCents: 20000, vatCents: 3000, vatRate: 15 }));
  it("always adds up to the total", () => { for (const t of [1, 999, 25000, 33333]) { const v = vatBreakdown(t, { enabled: true, rate: 15 }); expect(v.subtotalCents + v.vatCents).toBe(t); } });
  it("shows none when switched off", () => expect(vatBreakdown(25000, { enabled: false, rate: 15 })).toEqual({ subtotalCents: 25000, vatCents: 0, vatRate: 0 }));
});
