import type { BillingInterval, CarRequestStatus, DiscountDuration, DiscountType, SubscriptionStatus } from "@prisma/client";

/** Pure billing rules. No database, no clock: everything is passed in, so it is all unit tested. */

const SAST_MS = 2 * 3600_000;
const DAY_MS = 86_400_000;
export const INTERVAL_MONTHS: Record<BillingInterval, number> = { MONTHLY: 1, QUARTERLY: 3, YEARLY: 12 };
export const MIN_CHARGE_CENTS = 500;

/**
 * Adds calendar months in SAST, pinned to the original billing day.
 * 31 Jan + 1 = 28 Feb, and the next one is 31 Mar, not 28 Mar.
 */
export function addMonths(date: Date, months: number, anchorDay: number): Date {
  const local = new Date(date.getTime() + SAST_MS);
  const y = local.getUTCFullYear(), m = local.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(anchorDay, lastDay), local.getUTCHours(), local.getUTCMinutes(), local.getUTCSeconds()) - SAST_MS);
}

export const anchorOf = (date: Date) => new Date(date.getTime() + SAST_MS).getUTCDate();

/** First period for a new subscription. */
export function firstPeriod(now: Date, interval: BillingInterval) {
  const anchorDay = anchorOf(now);
  return { anchorDay, start: now, end: addMonths(now, INTERVAL_MONTHS[interval], anchorDay), allowanceResetAt: addMonths(now, 1, anchorDay) };
}

/**
 * Period after a renewal payment. A renewal near the boundary continues from the
 * old end date, so paying a day early or late never shifts the billing day. If
 * the subscription had lapsed for more than one cycle it restarts from today.
 */
export function renewPeriod(current: { end: Date; anchorDay: number }, now: Date, interval: BillingInterval) {
  const months = INTERVAL_MONTHS[interval];
  const continued = addMonths(current.end, months, current.anchorDay);
  if (continued > now) return { start: current.end, end: continued, anchorDay: current.anchorDay };
  const anchorDay = anchorOf(now);
  return { start: now, end: addMonths(now, months, anchorDay), anchorDay };
}

/** Next monthly allowance reset strictly after `now`. Null when no reset is due yet. */
export function allowanceReset(sub: { allowanceResetAt: Date; anchorDay: number }, now: Date): Date | null {
  if (sub.allowanceResetAt > now) return null;
  let next = sub.allowanceResetAt;
  while (next <= now) next = addMonths(next, 1, sub.anchorDay);
  return next;
}

/** Grace after a missed renewal before perks stop. Gateways retry cards for a few days. */
export const GRACE_DAYS = 3;
export function isEntitled(sub: { status: SubscriptionStatus; currentPeriodEnd: Date; cancelAtPeriodEnd: boolean }, now: Date) {
  if (sub.status !== "ACTIVE" && sub.status !== "PAST_DUE") return false;
  const grace = sub.cancelAtPeriodEnd ? 0 : GRACE_DAYS * DAY_MS;
  return sub.currentPeriodEnd.getTime() + grace > now.getTime();
}

export interface EntitlementSource {
  status: SubscriptionStatus;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  carsAllowance: number;
  carsUsed: number;
  allowanceResetAt: Date;
  mloGranted: boolean;
  package: { name: string; slug: string; priorityQueue: boolean };
}

/** The payload the game server receives. */
export function buildEntitlement(identifier: string, sub: EntitlementSource | null, now: Date) {
  if (!sub || !isEntitled(sub, now)) return { active: false as const };
  // The nightly job resets allowances. Until it runs, a due reset already counts.
  const used = sub.allowanceResetAt <= now ? 0 : sub.carsUsed;
  return {
    identifier,
    tier: sub.package.name,
    tierSlug: sub.package.slug,
    active: true as const,
    expiresAt: sub.currentPeriodEnd.toISOString(),
    perks: { carsPerMonth: sub.carsAllowance, carsRemaining: Math.max(0, sub.carsAllowance - used), walkInMlo: sub.mloGranted, priorityQueue: sub.package.priorityQueue },
  };
}

/**
 * How a car request status change affects the allowance: -1 gives one back, +1
 * takes one. Only counts while the request belongs to the current cycle.
 */
export function allowanceDelta(from: CarRequestStatus, to: CarRequestStatus, sameCycle: boolean): -1 | 0 | 1 {
  if (!sameCycle || from === to) return 0;
  if (to === "REJECTED") return -1;
  if (from === "REJECTED") return 1;
  return 0;
}

export const CAR_TRANSITIONS: Record<CarRequestStatus, CarRequestStatus[]> = {
  PENDING: ["APPROVED", "REJECTED"],
  APPROVED: ["INSTALLED", "REJECTED", "PENDING"],
  INSTALLED: ["APPROVED"],
  REJECTED: ["PENDING"],
};

export interface PromoLike {
  active: boolean;
  startsAt: Date | null;
  expiresAt: Date | null;
  maxUses: number | null;
  usedCount: number;
  discountType: DiscountType;
  discountValue: number;
  duration: DiscountDuration;
  packageIds: string[];
}
export type PromoResult = { ok: true; todayCents: number; recurringCents: number; discountCents: number } | { ok: false; reason: string };

/** Applies a promo code. The gateway minimum of R5.00 always holds for both amounts. */
export function applyPromo(promo: PromoLike, pkg: { id: string; priceCents: number }, now: Date): PromoResult {
  if (!promo.active) return { ok: false, reason: "This code is not active." };
  if (promo.startsAt && promo.startsAt > now) return { ok: false, reason: "This code is not live yet." };
  if (promo.expiresAt && promo.expiresAt <= now) return { ok: false, reason: "This code has expired." };
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) return { ok: false, reason: "This code has been used up." };
  if (promo.packageIds.length && !promo.packageIds.includes(pkg.id)) return { ok: false, reason: "This code does not apply to this package." };
  const off = promo.discountType === "PERCENT" ? Math.round((pkg.priceCents * promo.discountValue) / 100) : promo.discountValue;
  const today = Math.max(Math.min(MIN_CHARGE_CENTS, pkg.priceCents), pkg.priceCents - off);
  return { ok: true, todayCents: today, recurringCents: promo.duration === "EVERY_PAYMENT" ? today : pkg.priceCents, discountCents: pkg.priceCents - today };
}

/** VAT is contained in the price, as South African consumer prices must be. */
export function vatBreakdown(totalCents: number, vat: { enabled: boolean; rate: number }) {
  if (!vat.enabled || vat.rate <= 0) return { subtotalCents: totalCents, vatCents: 0, vatRate: 0 };
  const vatCents = Math.round((totalCents * vat.rate) / (100 + vat.rate));
  return { subtotalCents: totalCents - vatCents, vatCents, vatRate: vat.rate };
}

export const invoiceNumber = (n: number) => `ONYX-INV-${String(n).padStart(6, "0")}`;
export const monthlyCents = (cents: number, interval: BillingInterval) => Math.round(cents / INTERVAL_MONTHS[interval]);
