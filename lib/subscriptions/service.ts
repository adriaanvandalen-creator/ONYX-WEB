import "server-only";
import type { Order, Package, Payment, Prisma, Subscription, User } from "@prisma/client";
import { Prisma as P } from "@prisma/client";
import { randomBytes } from "node:crypto";
import * as mail from "@/emails/templates";
import { audit } from "../audit";
import { postEmbed, syncUserRoles } from "../discord";
import { runEffects, type Effect } from "../effects";
import { sendEmail } from "../email";
import { env } from "../env";
import { AppError } from "../errors";
import { formatDate, formatZAR } from "../format";
import { createInvoice, ensureInvoicePdf } from "../invoices";
import { PaystackProvider, activeProvider, providerByName, type CheckoutInput, type WebhookEvent } from "../payments";
import { prisma, type Tx } from "../prisma";
import { getSettings } from "../settings";
import type { Settings } from "../settings-schema";
import { GRACE_DAYS, addMonths, allowanceReset, applyPromo, firstPeriod, isEntitled, renewPeriod } from "./logic";

type Actor = Pick<User, "id" | "name" | "email"> | null;
type SubWithAll = Subscription & { package: Package & { perks?: { label: string }[] }; user: User };
const displayName = (u: User) => u.name ?? u.discordTag ?? "there";

/** The subscription that currently gives a player their perks, if any. */
export async function currentSubscription(userId: string, tx: Tx = prisma) {
  const subs = await tx.subscription.findMany({ where: { userId, status: { in: ["ACTIVE", "PAST_DUE"] } }, include: { package: { include: { perks: { orderBy: { sortOrder: "asc" } } } } }, orderBy: { createdAt: "desc" } });
  const now = new Date();
  return subs.find((s) => isEntitled(s, now)) ?? null;
}

// --------------------------------------------------------------------- checkout

export async function quote(pkg: Package, code: string | undefined | null) {
  const full = { todayCents: pkg.priceCents, recurringCents: pkg.priceCents, discountCents: 0, promoId: null as string | null, promo: null as null | { code: string; everyPayment: boolean } };
  const trimmed = code?.trim().toUpperCase();
  if (!trimmed) return full;
  const promo = await prisma.promoCode.findUnique({ where: { code: trimmed }, include: { packages: { select: { id: true } } } });
  if (!promo) throw new AppError("VALIDATION", "We do not know that promo code.", { promoCode: "We do not know that code" });
  const r = applyPromo({ ...promo, packageIds: promo.packages.map((p) => p.id) }, pkg, new Date());
  if (!r.ok) throw new AppError("VALIDATION", r.reason, { promoCode: r.reason });
  return { ...r, promoId: promo.id, promo: { code: promo.code, everyPayment: promo.duration === "EVERY_PAYMENT" } };
}

/** Subscriptions still holding a slot of a limited package. */
export const slotsTaken = (packageId: string, tx: Tx = prisma) => tx.subscription.count({ where: { packageId, status: { in: ["ACTIVE", "PAST_DUE"] } } });

export function checkoutInput(order: Order & { package: Package; user: User }): CheckoutInput {
  return {
    reference: order.reference,
    itemName: `ONYX RP ${order.package.name}`,
    description: order.package.entitlementText,
    amountCents: order.amountCents,
    recurringCents: order.recurringAmountCents,
    interval: order.package.interval,
    nextBillingDate: firstPeriod(order.createdAt, order.package.interval).end,
    customer: { email: order.user.email, name: order.user.name },
    returnUrl: `${env.APP_URL}/checkout/success?ref=${order.reference}`,
    cancelUrl: `${env.APP_URL}/checkout/cancelled?ref=${order.reference}`,
    notifyUrl: `${env.APP_URL}/api/webhooks/${order.provider}`,
  };
}

export async function createCheckout(user: User, input: { packageId: string; promoCode?: string }) {
  if (user.bannedFromStore) throw new AppError("FORBIDDEN", "Your store access is blocked. Open a support ticket if you think this is a mistake.");
  if (!user.discordId) throw new AppError("FORBIDDEN", "Sign in with Discord to subscribe. We need it to give you your role.");
  const pkg = await prisma.package.findFirst({ where: { id: input.packageId, visible: true, archivedAt: null } });
  if (!pkg) throw new AppError("NOT_FOUND", "That package is no longer available.");
  const current = await currentSubscription(user.id);
  if (current?.packageId === pkg.id && !current.cancelAtPeriodEnd) throw new AppError("CONFLICT", `You already have ${pkg.name}. It renews on ${formatDate(current.currentPeriodEnd)}.`);
  if (pkg.stockLimit !== null && (await slotsTaken(pkg.id)) >= pkg.stockLimit) throw new AppError("CONFLICT", `${pkg.name} is sold out right now.`);

  const [q, provider] = await Promise.all([quote(pkg, input.promoCode), activeProvider()]);
  if (provider.name === "paystack" && pkg.interval === "QUARTERLY") throw new AppError("UNAVAILABLE", "This package cannot be bought online right now. Please open a ticket.");
  const order = await prisma.order.create({
    data: {
      reference: `ONYX-${randomBytes(9).toString("hex").toUpperCase()}`,
      userId: user.id,
      packageId: pkg.id,
      promoCodeId: q.promoId,
      amountCents: q.todayCents,
      recurringAmountCents: q.recurringCents,
      discountCents: q.discountCents,
      provider: provider.name,
      termsAcceptedAt: new Date(),
    },
    include: { package: true, user: true },
  });
  return provider.createSubscriptionCheckout(checkoutInput(order));
}

// --------------------------------------------------------------------- effects

const roleEffect = (userId: string): Effect => ({ name: "discord.roles", run: () => syncUserRoles(userId) });

function receiptEffect(sub: SubWithAll, payment: Payment, invoiceId: string, renewal: boolean): Effect {
  return {
    name: "email.receipt",
    run: async () => {
      const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId } });
      const pdf = await ensureInvoicePdf(inv);
      const perks = renewal ? [] : (await prisma.perk.findMany({ where: { packageId: sub.packageId }, orderBy: { sortOrder: "asc" } })).map((x) => x.label);
      const m = mail.subscriptionReceipt({ appUrl: env.APP_URL, name: displayName(sub.user), tier: sub.package.name, amount: formatZAR(payment.amountCents), invoice: inv.number, renews: sub.cancelAtPeriodEnd ? "None, cancelled" : `${formatZAR(sub.chargedAmountCents)} on ${formatDate(sub.currentPeriodEnd)}`, renewal, perks });
      await sendEmail({ to: sub.user.email, ...m, attachments: [{ filename: `${inv.number}.pdf`, content: pdf }] });
    },
  };
}

export async function resendInvoice(invoiceId: string) {
  const inv = await prisma.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { payment: true, subscription: { include: { package: true, user: true } } } });
  if (!inv.subscription) throw new AppError("NOT_FOUND", "That invoice has no subscription attached.");
  if (!inv.subscription.user.email) throw new AppError("CONFLICT", "This player has no email address on file.");
  await receiptEffect(inv.subscription, inv.payment, inv.id, true).run();
  return inv.number;
}

/** Ends a subscription now: status, MLO flag, role and email. Call inside a transaction; returns what to do after commit. */
async function endNow(tx: Tx, sub: SubWithAll, status: "CANCELLED" | "EXPIRED", notify = true): Promise<Effect[]> {
  await tx.subscription.update({ where: { id: sub.id }, data: { status, endedAt: new Date(), mloGranted: false, cancelAtPeriodEnd: true } });
  const effects = [roleEffect(sub.userId)];
  if (notify) effects.push({ name: "email.ended", run: () => sendEmail({ to: sub.user.email, ...mail.subscriptionCancelled({ appUrl: env.APP_URL, name: displayName(sub.user), tier: sub.package.name, until: null }) }) });
  return effects;
}

// --------------------------------------------------------------------- webhooks

/**
 * The only place money turns into perks. The event row is written in the same
 * transaction as its consequences: a repeat delivery hits the unique key and is
 * ignored, and a crash rolls both back so the gateway's retry works.
 */
export async function processWebhook(provider: string, event: WebhookEvent): Promise<{ status: "processed" | "duplicate" | "ignored" | "rejected" }> {
  const { billing } = await getSettings();
  let effects: Effect[] = [];
  let problem: string | null = null;
  try {
    await prisma.$transaction(
      async (tx) => {
        effects = [];
        problem = null;
        const row = await tx.webhookEvent.create({ data: { provider, providerEventId: event.id, type: event.type, payload: event.raw as Prisma.InputJsonValue } });
        if (event.type === "ignored") return;
        const outcome = await handle(tx, provider, event, billing);
        effects = outcome.effects;
        problem = outcome.problem ?? null;
        if (problem) await tx.webhookEvent.update({ where: { id: row.id }, data: { error: problem } });
      },
      { timeout: 20_000 },
    );
  } catch (e) {
    if (e instanceof P.PrismaClientKnownRequestError && e.code === "P2002" && String(e.meta?.target).includes("providerEventId")) return { status: "duplicate" };
    throw e;
  }
  if (problem) {
    console.error(JSON.stringify({ level: "warn", webhook: event.id, problem }));
    effects.push({ name: "discord.problem", run: () => postEmbed("staff", { title: "Payment needs a look", description: problem!, fields: [{ name: "Gateway", value: provider }, { name: "Reference", value: event.reference ?? event.subscriptionId ?? "-" }] }) });
  }
  await runEffects(effects);
  return { status: event.type === "ignored" ? "ignored" : problem ? "rejected" : "processed" };
}

interface Outcome {
  effects: Effect[];
  problem?: string;
}

const include = { package: true, user: true } as const;

/** Locks the order row so two simultaneous deliveries for one order run one after the other. */
async function lockOrder(tx: Tx, reference: string) {
  await tx.$queryRaw`SELECT id FROM \`Order\` WHERE reference = ${reference} FOR UPDATE`;
  return tx.order.findUnique({ where: { reference }, include: { package: true, user: true, subscription: { include } } });
}

async function handle(tx: Tx, provider: string, event: WebhookEvent, billing: Settings["billing"]): Promise<Outcome> {
  const order = event.reference ? await lockOrder(tx, event.reference) : null;
  if (order && order.provider !== provider) return { effects: [], problem: `Order ${order.reference} belongs to ${order.provider}, not ${provider}.` };
  let sub: SubWithAll | null = order?.subscription ?? null;
  if (!sub && event.subscriptionId) sub = await tx.subscription.findFirst({ where: { provider, providerSubscriptionId: event.subscriptionId }, include });
  if (sub) {
    await tx.$queryRaw`SELECT id FROM Subscription WHERE id = ${sub.id} FOR UPDATE`;
    sub = await tx.subscription.findUniqueOrThrow({ where: { id: sub.id }, include });
  }

  switch (event.type) {
    case "payment.succeeded": {
      if (event.paymentRef && (await tx.payment.findUnique({ where: { provider_providerRef: { provider, providerRef: event.paymentRef } } }))?.status === "SUCCEEDED") return { effects: [] };
      if (sub) return renew(tx, provider, event, sub, order?.id ?? null, billing);
      if (order && order.status !== "PAID") return activate(tx, provider, event, order, billing);
      return { effects: [], problem: "A payment arrived that does not match any order or subscription." };
    }
    case "payment.failed": {
      if (event.paymentRef && (sub || order)) {
        await tx.payment.upsert({
          where: { provider_providerRef: { provider, providerRef: event.paymentRef } },
          create: { provider, providerRef: event.paymentRef, userId: (sub ?? order!).userId, orderId: order?.id, subscriptionId: sub?.id, amountCents: event.amountCents ?? sub?.chargedAmountCents ?? order!.amountCents, status: "FAILED", failureReason: event.reason, rawPayload: event.raw as Prisma.InputJsonValue },
          update: {},
        });
      }
      if (sub && sub.status === "ACTIVE") {
        const s = sub;
        await tx.subscription.update({ where: { id: s.id }, data: { status: "PAST_DUE" } });
        const until = formatDate(new Date(s.currentPeriodEnd.getTime() + GRACE_DAYS * 86_400_000));
        return { effects: [{ name: "email.failed", run: () => sendEmail({ to: s.user.email, ...mail.paymentFailed({ appUrl: env.APP_URL, name: displayName(s.user), tier: s.package.name, amount: formatZAR(event.amountCents ?? s.chargedAmountCents), until }) }) }] };
      }
      if (order && order.status === "PENDING") await tx.order.update({ where: { id: order.id }, data: { status: "FAILED" } });
      return { effects: [] };
    }
    case "subscription.activated": {
      if (sub && event.subscriptionId && !sub.providerSubscriptionId) await tx.subscription.update({ where: { id: sub.id }, data: { providerSubscriptionId: event.subscriptionId, providerToken: event.subscriptionToken } });
      return { effects: [] };
    }
    case "subscription.cancelled": {
      if (!sub) {
        if (order && order.status === "PENDING") await tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
        return { effects: [] };
      }
      if (sub.status === "CANCELLED" || sub.status === "EXPIRED" || sub.cancelAtPeriodEnd) return { effects: [] };
      await audit({ action: "subscription.cancelled", entity: "Subscription", entityId: sub.id, after: { by: provider } }, tx);
      return { effects: await scheduleEnd(tx, sub, "Cancelled at the payment gateway") };
    }
    case "subscription.expired": {
      if (!sub || sub.status === "CANCELLED" || sub.status === "EXPIRED") return { effects: [] };
      await audit({ action: "subscription.expired", entity: "Subscription", entityId: sub.id, after: { by: provider } }, tx);
      return { effects: await endNow(tx, sub, "EXPIRED") };
    }
    case "refund.processed": {
      const payment = event.paymentRef ? await tx.payment.findUnique({ where: { provider_providerRef: { provider, providerRef: event.paymentRef } } }) : null;
      if (!payment) return { effects: [], problem: "A refund arrived for a payment we do not have." };
      // Refunds started here are already counted; ones started at the gateway are added now.
      const total = payment.status === "REFUND_PENDING" ? payment.refundedCents : Math.min(payment.amountCents, payment.refundedCents + (event.amountCents ?? payment.amountCents));
      await tx.payment.update({ where: { id: payment.id }, data: { refundedCents: total, status: total >= payment.amountCents ? "REFUNDED" : "PARTIALLY_REFUNDED" } });
      if (payment.orderId && total >= payment.amountCents) await tx.order.update({ where: { id: payment.orderId }, data: { status: "REFUNDED" } });
      await audit({ action: "payment.refunded", entity: "Payment", entityId: payment.id, after: { refundedCents: total } }, tx);
      return { effects: [] };
    }
    default:
      return { effects: [] };
  }
}

async function activate(tx: Tx, provider: string, event: WebhookEvent, order: Order & { package: Package; user: User }, billing: Settings["billing"]): Promise<Outcome> {
  if (event.amountCents === undefined || Math.abs(event.amountCents - order.amountCents) > 1) {
    return { effects: [], problem: `Order ${order.reference} expected ${formatZAR(order.amountCents)} but the gateway reported ${event.amountCents === undefined ? "no amount" : formatZAR(event.amountCents)}. Nothing was activated.` };
  }
  const now = new Date();
  const effects: Effect[] = [];

  // Moving to another tier: the old subscription ends now and stops billing.
  const previous = await tx.subscription.findMany({ where: { userId: order.userId, status: { in: ["ACTIVE", "PAST_DUE"] } }, include });
  for (const old of previous) {
    await endNow(tx, old, "CANCELLED", false);
    if (old.providerSubscriptionId && !old.cancelAtPeriodEnd) effects.push(cancelAtGateway(old));
  }

  const period = firstPeriod(now, order.package.interval);
  const sub = await tx.subscription.create({
    data: {
      userId: order.userId,
      packageId: order.packageId,
      status: "ACTIVE",
      chargedAmountCents: order.recurringAmountCents,
      interval: order.package.interval,
      currentPeriodStart: period.start,
      currentPeriodEnd: period.end,
      anchorDay: period.anchorDay,
      allowanceResetAt: period.allowanceResetAt,
      provider,
      providerSubscriptionId: event.subscriptionId ?? (provider === "mock" ? `MOCKSUB-${order.reference}` : null),
      providerToken: event.subscriptionToken,
      carsAllowance: order.package.carsPerMonth,
      mloGranted: order.package.walkInMlo,
    },
    include,
  });
  await tx.order.update({ where: { id: order.id }, data: { status: "PAID", subscriptionId: sub.id } });
  if (order.promoCodeId) await tx.promoCode.update({ where: { id: order.promoCodeId }, data: { usedCount: { increment: 1 } } });
  const { payment, invoice } = await recordPayment(tx, provider, event, sub, order.id, billing);
  await audit({ actor: null, action: "subscription.activated", entity: "Subscription", entityId: sub.id, after: { player: displayName(order.user), package: order.package.name, chargedAmountCents: sub.chargedAmountCents, replaced: previous.map((p) => p.id) } }, tx);

  effects.push(roleEffect(sub.userId), receiptEffect(sub, payment, invoice.id, false), {
    name: "discord.supporter",
    run: () => postEmbed("supporters", { title: `${displayName(order.user)} just went ${order.package.name}`, description: order.package.subtitle, color: order.package.crownStyle === "GOLD" ? 0xf5c451 : undefined }),
  });
  if (event.followUp) effects.unshift(paystackSubscribe(sub, event.followUp));
  return { effects };
}

async function renew(tx: Tx, provider: string, event: WebhookEvent, sub: SubWithAll, orderId: string | null, billing: Settings["billing"]): Promise<Outcome> {
  const { payment, invoice } = await recordPayment(tx, provider, event, sub, orderId, billing);
  if (sub.endedAt) return { effects: [], problem: `${displayName(sub.user)} was charged ${formatZAR(payment.amountCents)} for a ${sub.package.name} subscription that already ended. Cancel it at ${provider} and refund the payment.` };
  if (payment.amountCents < sub.chargedAmountCents - 1) return { effects: [], problem: `${displayName(sub.user)}'s renewal was ${formatZAR(payment.amountCents)} instead of ${formatZAR(sub.chargedAmountCents)}. The subscription was not extended.` };

  const period = renewPeriod({ end: sub.currentPeriodEnd, anchorDay: sub.anchorDay }, new Date(), sub.interval);
  const nextReset = addMonths(period.start, 1, period.anchorDay);
  // The nightly job may have reset this cycle already. Resetting twice would hand out free requests.
  const alreadyReset = sub.allowanceResetAt >= nextReset;
  const updated = await tx.subscription.update({
    where: { id: sub.id },
    data: {
      status: "ACTIVE",
      currentPeriodStart: period.start,
      currentPeriodEnd: period.end,
      anchorDay: period.anchorDay,
      mloGranted: sub.package.walkInMlo,
      carsAllowance: sub.package.carsPerMonth,
      ...(alreadyReset ? {} : { carsUsed: 0, allowanceResetAt: nextReset }),
    },
    include,
  });
  await audit({ action: "subscription.renewed", entity: "Subscription", entityId: sub.id, before: { currentPeriodEnd: sub.currentPeriodEnd }, after: { currentPeriodEnd: updated.currentPeriodEnd } }, tx);
  return { effects: [roleEffect(sub.userId), receiptEffect(updated, payment, invoice.id, true)] };
}

async function recordPayment(tx: Tx, provider: string, event: WebhookEvent, sub: SubWithAll, orderId: string | null, billing: Settings["billing"]) {
  const amountCents = event.amountCents ?? sub.chargedAmountCents;
  const data = { userId: sub.userId, orderId, subscriptionId: sub.id, amountCents, status: "SUCCEEDED" as const, failureReason: null, rawPayload: event.raw as Prisma.InputJsonValue };
  const providerRef = event.paymentRef ?? event.id;
  // A card that failed and then succeeded keeps one row under the same reference.
  const payment = await tx.payment.upsert({ where: { provider_providerRef: { provider, providerRef } }, create: { provider, providerRef, ...data }, update: data });
  const invoice = await createInvoice(tx, { user: sub.user, paymentId: payment.id, subscriptionId: sub.id, description: `ONYX RP ${sub.package.name} (${{ MONTHLY: "1 month", QUARTERLY: "3 months", YEARLY: "12 months" }[sub.interval]})`, totalCents: amountCents }, billing);
  return { payment, invoice };
}

const paystackSubscribe = (sub: SubWithAll, f: NonNullable<WebhookEvent["followUp"]>): Effect => ({
  name: "paystack.subscribe",
  run: async () => {
    try {
      const provider = providerByName("paystack") as PaystackProvider;
      const handle = await provider.startSubscription({ customer: f.customer, authorization: f.authorization, amountCents: sub.chargedAmountCents, itemName: `ONYX RP ${sub.package.name}`, interval: sub.interval, startDate: sub.currentPeriodEnd });
      await prisma.subscription.update({ where: { id: sub.id }, data: { providerSubscriptionId: handle.id, providerToken: handle.token } });
    } catch (e) {
      await postEmbed("staff", { title: "Renewal not set up", description: `${displayName(sub.user)} paid for ${sub.package.name}, but Paystack did not create the recurring subscription. It ends on ${formatDate(sub.currentPeriodEnd)} unless fixed.` });
      throw e;
    }
  },
});

const cancelAtGateway = (sub: Subscription): Effect => ({
  name: "gateway.cancel",
  run: async () => {
    try {
      await providerByName(sub.provider).cancelSubscription({ id: sub.providerSubscriptionId!, token: sub.providerToken });
    } catch (e) {
      await postEmbed("staff", { title: "Old subscription still billing", description: `Subscription ${sub.providerSubscriptionId} could not be cancelled at ${sub.provider}. Cancel it there by hand.` });
      throw e;
    }
  },
});

// --------------------------------------------------------------------- player and staff actions

async function scheduleEnd(tx: Tx, sub: SubWithAll, reason: string): Promise<Effect[]> {
  if (!isEntitled({ ...sub, cancelAtPeriodEnd: true }, new Date())) return endNow(tx, sub, "CANCELLED");
  await tx.subscription.update({ where: { id: sub.id }, data: { cancelAtPeriodEnd: true, cancelledAt: new Date(), cancelReason: reason.slice(0, 500) } });
  return [{ name: "email.cancelled", run: () => sendEmail({ to: sub.user.email, ...mail.subscriptionCancelled({ appUrl: env.APP_URL, name: displayName(sub.user), tier: sub.package.name, until: formatDate(sub.currentPeriodEnd) }) }) }];
}

/**
 * Stops billing first, then marks the subscription to end. If the gateway
 * refuses, nothing changes here, so nobody is told they cancelled while still
 * being charged.
 */
export async function cancelSubscription(subId: string, opts: { reason: string; immediately?: boolean; actor: Actor; ip?: string }) {
  const sub = await prisma.subscription.findUnique({ where: { id: subId }, include });
  if (!sub) throw new AppError("NOT_FOUND", "Subscription not found.");
  if (sub.endedAt) throw new AppError("CONFLICT", "That subscription has already ended.");
  if (sub.cancelAtPeriodEnd && !opts.immediately) throw new AppError("CONFLICT", "That subscription is already cancelled.");
  if (sub.providerSubscriptionId && !sub.cancelAtPeriodEnd) await providerByName(sub.provider).cancelSubscription({ id: sub.providerSubscriptionId, token: sub.providerToken });
  const effects = await prisma.$transaction(async (tx) => {
    const fx = opts.immediately ? await endNow(tx, sub, "CANCELLED") : await scheduleEnd(tx, sub, opts.reason);
    await audit({ actor: opts.actor, action: opts.immediately ? "subscription.ended" : "subscription.cancelled", entity: "Subscription", entityId: sub.id, before: { status: sub.status }, after: { reason: opts.reason, immediately: Boolean(opts.immediately) }, ip: opts.ip }, tx);
    return fx;
  });
  await runEffects(effects);
}

/** Adds free days. The gateway keeps its own billing date; each renewal continues from the extended end. */
export async function compDays(subId: string, days: number, opts: { reason: string; actor: Actor; ip?: string }) {
  const sub = await prisma.subscription.findUnique({ where: { id: subId } });
  if (!sub) throw new AppError("NOT_FOUND", "Subscription not found.");
  const base = Math.max(sub.currentPeriodEnd.getTime(), Date.now());
  const end = new Date(base + days * 86_400_000);
  const revived = sub.status !== "ACTIVE";
  if (revived && (await currentSubscription(sub.userId))) throw new AppError("CONFLICT", "This player has another active subscription.");
  const pkg = await prisma.package.findUniqueOrThrow({ where: { id: sub.packageId } });
  await prisma.$transaction([
    prisma.subscription.update({ where: { id: subId }, data: { currentPeriodEnd: end, ...(revived ? { status: "ACTIVE", endedAt: null, mloGranted: pkg.walkInMlo } : {}) } }),
    audit({ actor: opts.actor, action: "subscription.extended", entity: "Subscription", entityId: subId, before: { currentPeriodEnd: sub.currentPeriodEnd, status: sub.status }, after: { currentPeriodEnd: end, days, reason: opts.reason }, ip: opts.ip }),
  ]);
  await runEffects([roleEffect(sub.userId)]);
  return end;
}

/** Moves one subscriber to the package's current price. The only way an existing charge ever changes. */
export async function migratePrice(subId: string, opts: { actor: Actor; ip?: string }) {
  const sub = await prisma.subscription.findUnique({ where: { id: subId }, include });
  if (!sub || sub.endedAt) throw new AppError("NOT_FOUND", "That subscription is not active.");
  if (sub.cancelAtPeriodEnd) throw new AppError("CONFLICT", "That subscription is cancelled, so it will not be charged again.");
  if (sub.chargedAmountCents === sub.package.priceCents) throw new AppError("CONFLICT", "This subscriber already pays the current price.");
  if (!sub.providerSubscriptionId) throw new AppError("CONFLICT", "The gateway has not confirmed this subscription yet.");
  const handle = await providerByName(sub.provider).updateSubscriptionAmount({ id: sub.providerSubscriptionId, token: sub.providerToken }, { amountCents: sub.package.priceCents, itemName: `ONYX RP ${sub.package.name}`, interval: sub.interval, nextBillingDate: sub.currentPeriodEnd });
  await prisma.$transaction([
    prisma.subscription.update({ where: { id: subId }, data: { chargedAmountCents: sub.package.priceCents, ...(handle ? { providerSubscriptionId: handle.id, providerToken: handle.token } : {}) } }),
    audit({ actor: opts.actor, action: "subscription.price_migrated", entity: "Subscription", entityId: subId, before: { chargedAmountCents: sub.chargedAmountCents }, after: { chargedAmountCents: sub.package.priceCents }, ip: opts.ip }),
  ]);
}

export async function refundPayment(paymentId: string, opts: { amountCents: number; reason: string; endSubscription: boolean; actor: Actor; ip?: string }) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: { user: true } });
  if (!payment || payment.status === "FAILED") throw new AppError("NOT_FOUND", "There is no completed payment to refund.");
  const left = payment.amountCents - payment.refundedCents;
  if (opts.amountCents < 1 || opts.amountCents > left) throw new AppError("VALIDATION", `You can refund up to ${formatZAR(left)}.`, { amount: `Up to ${formatZAR(left)}` });
  // Reserve the amount first, so two staff refunding at once cannot pay out twice.
  const claimed = await prisma.payment.updateMany({ where: { id: paymentId, refundedCents: payment.refundedCents }, data: { refundedCents: { increment: opts.amountCents }, status: "REFUND_PENDING", refundReason: opts.reason } });
  if (!claimed.count) throw new AppError("CONFLICT", "Someone else just changed this payment. Reload and try again.");
  try {
    await providerByName(payment.provider).refundPayment(payment.providerRef, opts.amountCents, opts.reason);
  } catch (e) {
    await prisma.payment.update({ where: { id: paymentId }, data: { refundedCents: payment.refundedCents, status: payment.status, refundReason: payment.refundReason } });
    throw e;
  }
  const total = payment.refundedCents + opts.amountCents;
  // Paystack confirms refunds by webhook. PayFast answers straight away and documents no refund notification.
  const status = payment.provider === "paystack" ? "REFUND_PENDING" : total >= payment.amountCents ? "REFUNDED" : "PARTIALLY_REFUNDED";
  await prisma.$transaction([
    prisma.payment.update({ where: { id: paymentId }, data: { status } }),
    ...(payment.orderId && total >= payment.amountCents ? [prisma.order.update({ where: { id: payment.orderId }, data: { status: "REFUNDED" } })] : []),
    audit({ actor: opts.actor, action: "payment.refund", entity: "Payment", entityId: paymentId, before: { refundedCents: payment.refundedCents }, after: { refundedCents: total, reason: opts.reason }, ip: opts.ip }),
  ]);
  await runEffects([{ name: "email.refund", run: () => sendEmail({ to: payment.user.email, ...mail.refundIssued({ appUrl: env.APP_URL, name: displayName(payment.user), amount: formatZAR(opts.amountCents), reason: opts.reason }) }) }]);
  if (opts.endSubscription && payment.subscriptionId) {
    const sub = await prisma.subscription.findUnique({ where: { id: payment.subscriptionId } });
    if (sub && !sub.endedAt) await cancelSubscription(sub.id, { reason: `Refunded: ${opts.reason}`, immediately: true, actor: opts.actor, ip: opts.ip });
  }
}

// --------------------------------------------------------------------- nightly job

export async function reconcile(now = new Date()) {
  const report = { expired: 0, allowancesReset: 0, staleOrders: 0, postsPublished: 0, rolesSynced: 0, rolesFailed: 0, codesRemoved: 0 };

  const live = await prisma.subscription.findMany({ where: { status: { in: ["ACTIVE", "PAST_DUE"] } }, include });
  const touched = new Set<string>();
  for (const sub of live) {
    if (!isEntitled(sub, now)) {
      const effects = await prisma.$transaction(async (tx) => {
        const fx = await endNow(tx, sub, sub.cancelAtPeriodEnd ? "CANCELLED" : "EXPIRED");
        await audit({ action: "subscription.expired", entity: "Subscription", entityId: sub.id, after: { by: "nightly job" } }, tx);
        return fx;
      });
      // Roles are synced once for everyone below.
      await runEffects(effects.filter((e) => e.name !== "discord.roles"));
      if (!sub.cancelAtPeriodEnd && sub.providerSubscriptionId) await runEffects([cancelAtGateway(sub)]);
      report.expired++;
    } else {
      const next = allowanceReset(sub, now);
      if (next) {
        const r = await prisma.subscription.updateMany({ where: { id: sub.id, allowanceResetAt: sub.allowanceResetAt }, data: { carsUsed: 0, carsAllowance: sub.package.carsPerMonth, allowanceResetAt: next } });
        report.allowancesReset += r.count;
      }
    }
    touched.add(sub.userId);
  }

  report.staleOrders = (await prisma.order.updateMany({ where: { status: "PENDING", createdAt: { lt: new Date(now.getTime() - 48 * 3600_000) } }, data: { status: "CANCELLED" } })).count;
  report.postsPublished = (await prisma.newsPost.updateMany({ where: { status: "SCHEDULED", publishedAt: { lte: now } }, data: { status: "PUBLISHED" } })).count;
  report.codesRemoved = (await prisma.linkCode.deleteMany({ where: { expiresAt: { lt: now }, consumedAt: null } })).count;

  // Also revisit anyone whose role should have been removed but was not.
  for (const s of await prisma.subscription.findMany({ where: { roleAssigned: true }, select: { userId: true } })) touched.add(s.userId);
  for (const userId of touched) {
    try {
      if ((await syncUserRoles(userId)) === "synced") report.rolesSynced++;
    } catch (e) {
      report.rolesFailed++;
      console.error("role sync failed", (e as Error).message);
    }
  }
  return report;
}
