import type { User } from "@prisma/client";
import { Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, Notice } from "@/components/ui/misc";
import { RingMeter } from "@/components/ui/meter";
import { botConfigured } from "@/lib/discord";
import { INTERVAL_LABEL, formatDate, formatDateTime, formatZAR } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/storage";
import { currentSubscription } from "@/lib/subscriptions/service";
import { QUESTION_LABELS } from "@/lib/validation/public";
import { CancelSubscription, CarRequestForm, LinkCode, PrivacyTools, SettingsForm } from "./forms";

const H = ({ children }: { children: React.ReactNode }) => <h2 className="text-[1.6rem] font-semibold leading-tight">{children}</h2>;
const left = (s: { carsAllowance: number; carsUsed: number; allowanceResetAt: Date }) => Math.max(0, s.carsAllowance - (s.allowanceResetAt <= new Date() ? 0 : s.carsUsed));

function NoPackage({ what }: { what: string }) {
  return <EmptyState title="You do not have a package yet" action={<Button asChild><Link href="/packages">See the packages</Link></Button>}>{what}</EmptyState>;
}

export async function OverviewTab({ user }: { user: User }) {
  const [sub, settings, app, openRequests] = await Promise.all([
    currentSubscription(user.id), getSettings(),
    prisma.whitelistApplication.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { status: true } }),
    prisma.carRequest.count({ where: { userId: user.id, status: { in: ["PENDING", "APPROVED"] } } }),
  ]);
  const linked = Boolean(user.licenseId || user.steamHex || user.fivemIdentifier);
  const todo: [string, string, string, boolean][] = [
    ["Link your FiveM account", "So your perks work in the city.", "/account?tab=connections", linked],
    ["Get whitelisted", app?.status === "PENDING" ? "Staff are reading your application." : "Send in your application.", "/apply", user.whitelisted],
  ];
  return (
    <div className="grid gap-12">
      {sub ? (
        <section aria-label="Your package" className="grid overflow-hidden border bg-black lg:grid-cols-[1.1fr_1fr]">
          <div className="relative min-h-[240px] bg-panel">
            {sub.package.imageUrl && <Image src={mediaUrl(sub.package.imageUrl)} alt="" fill priority sizes="(max-width: 1024px) 100vw, 620px" className="object-cover" />}
          </div>
          <div className="p-7 sm:p-9">
            <p className="display text-[3.4rem] text-chrome-1">{sub.package.name}</p>
            <p className="mt-1 text-text/85">{sub.package.entitlementText}</p>
            <p className="mt-5 text-text">{sub.cancelAtPeriodEnd ? <>Ends on <strong>{formatDate(sub.currentPeriodEnd)}</strong></> : <>Renews on <strong>{formatDate(sub.currentPeriodEnd)}</strong> at {formatZAR(sub.chargedAmountCents)}</>}</p>
            {sub.status === "PAST_DUE" && <Notice tone="danger" className="mt-4">Your last payment failed. Your perks stay on for three days after the renewal date. Check your card with the bank, or <Link href="/support?category=Billing" className="underline">ask us</Link>.</Notice>}
            <div className="mt-7 flex flex-wrap items-center gap-x-9 gap-y-6">
              {sub.carsAllowance > 0 && <RingMeter value={left(sub)} max={sub.carsAllowance} label="car requests left this month" />}
              <dl className="grid gap-4">
                {sub.carsAllowance > 0 && <div><dt className="text-muted">Car requests reset</dt><dd className="font-semibold">{formatDate(sub.allowanceResetAt)}</dd></div>}
                <div><dt className="text-muted">Walk-in MLO</dt><dd className="font-semibold">{sub.mloGranted ? "Switched on" : "Not in this package"}</dd></div>
              </dl>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              {left(sub) > 0 && <Button asChild><Link href="/account?tab=cars">Request a car</Link></Button>}
              <Button asChild variant="outline"><Link href="/account?tab=billing">Manage billing</Link></Button>
            </div>
          </div>
        </section>
      ) : <NoPackage what="A Royalty Package gives you car requests, a Discord role and priority queue. The bigger ones include your own walk-in MLO." />}
      <section>
        <H>Getting into the city</H>
        <ul className="mt-4 border-t">
          {todo.map(([title, body, href, done]) => (
            <li key={title} className="relative flex items-center gap-4 border-b py-4">
              <span className={`grid h-7 w-7 shrink-0 place-items-center border-2 ${done ? "border-success bg-success text-void" : "border-chrome-1/30"}`}>{done && <Check className="h-4 w-4" strokeWidth={3} aria-hidden />}</span>
              <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="text-muted">{done ? "Done" : body}</span></span>
              {!done && <Link href={href} className="text-link after:absolute after:inset-0">Open</Link>}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-muted">{openRequests > 0 && <>You have {openRequests} car {openRequests === 1 ? "request" : "requests"} in progress. </>}{user.whitelisted && (settings.discord.inviteUrl || botConfigured()) ? <a href="/api/discord-invite" target="_blank" rel="noreferrer" className="text-link">Join our Discord</a> : settings.discord.inviteUrl && <a href={settings.discord.inviteUrl} target="_blank" rel="noreferrer" className="text-link">Open our Discord</a>}</p>
      </section>
    </div>
  );
}

export async function CarsTab({ user }: { user: User }) {
  const [sub, requests] = await Promise.all([
    currentSubscription(user.id),
    prisma.carRequest.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50, include: { events: { orderBy: { createdAt: "asc" } } } }),
  ]);
  const n = sub ? left(sub) : 0;
  return (
    <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.1fr]">
      <section>
        <H>Request a car</H>
        {sub && sub.carsAllowance > 0 ? (
          <>
            <p className="mb-6 mt-2 text-text/85">{n > 0 ? `You have ${n} of ${sub.carsAllowance} left until ${formatDate(sub.allowanceResetAt)}.` : `You have used all ${sub.carsAllowance} for this month. New ones arrive on ${formatDate(sub.allowanceResetAt)}.`}</p>
            <CarRequestForm left={n} />
          </>
        ) : <div className="mt-5"><NoPackage what="Every package comes with car requests each month." /></div>}
      </section>
      <section>
        <H>Your requests</H>
        {requests.length === 0 && <p className="mt-4 text-muted">Cars you ask for show up here, with each step staff take.</p>}
        <ul className="mt-5 grid gap-4">
          {requests.map((r) => (
            <li key={r.id} className="border bg-black p-5">
              <div className="flex items-start justify-between gap-4"><p className="min-w-0 break-words text-lg font-semibold">{r.carName}</p><StatusBadge status={r.status} /></div>
              <ol className="mt-4 grid gap-0">
                {r.events.map((e, i) => (
                  <li key={e.id} className="relative pb-4 pl-6 last:pb-0">
                    {i < r.events.length - 1 && <span aria-hidden className="absolute bottom-0 left-[4px] top-3 w-0.5 bg-chrome-1/20" />}
                    <span aria-hidden className={`absolute left-0 top-[7px] h-2.5 w-2.5 ${i === r.events.length - 1 ? "bg-chrome-1" : "bg-chrome-3"}`} />
                    <p className="text-text">{{ PENDING: "Sent to staff", APPROVED: "Approved", INSTALLED: "In the city", REJECTED: "Declined, request returned" }[e.status]} <span className="text-sm text-muted">{formatDateTime(e.createdAt)}</span></p>
                    {e.note && <p className="mt-0.5 text-text/80">{e.note}</p>}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export async function BillingTab({ user }: { user: User }) {
  const [sub, payments] = await Promise.all([
    currentSubscription(user.id),
    prisma.payment.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 60, include: { invoice: { select: { number: true } }, subscription: { select: { package: { select: { name: true } } } }, order: { select: { package: { select: { name: true } } } } } }),
  ]);
  return (
    <div className="grid gap-14">
      <section>
        <H>Your subscription</H>
        {sub ? (
          <div className="mt-4">
            <p className="max-w-[62ch] leading-relaxed text-text/90">{sub.package.name} costs {formatZAR(sub.chargedAmountCents)} {INTERVAL_LABEL[sub.interval]}. {sub.cancelAtPeriodEnd ? `It is cancelled and ends on ${formatDate(sub.currentPeriodEnd)}.` : `The next payment is on ${formatDate(sub.currentPeriodEnd)}.`}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {sub.cancelAtPeriodEnd ? <Button asChild><Link href={`/checkout/${sub.package.slug}`}>Subscribe again</Link></Button> : <Button asChild variant="outline"><Link href="/packages">Change tier</Link></Button>}
              {!sub.cancelAtPeriodEnd && <CancelSubscription tier={sub.package.name} until={formatDate(sub.currentPeriodEnd)} />}
            </div>
          </div>
        ) : <div className="mt-5"><NoPackage what="Your payments and invoices will show here once you subscribe." /></div>}
      </section>
      {payments.length > 0 && (
        <section>
          <H>Payments</H>
          <div className="relative mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left">
              <thead className="text-muted"><tr><th scope="col" className="py-3 pr-4 font-medium">Date</th><th scope="col" className="py-3 pr-4 font-medium">For</th><th scope="col" className="py-3 pr-4 text-right font-medium">Amount</th><th scope="col" className="py-3 pr-4 font-medium">Status</th><th scope="col" className="py-3 font-medium">Invoice</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-t">
                    <td className="whitespace-nowrap py-3.5 pr-4">{formatDate(p.createdAt)}</td>
                    <td className="py-3.5 pr-4">{p.subscription?.package.name ?? p.order?.package.name ?? "Package"}</td>
                    <td className="tabular whitespace-nowrap py-3.5 pr-4 text-right font-semibold">{formatZAR(p.amountCents)}{p.refundedCents > 0 && <span className="block text-sm font-normal text-muted">{formatZAR(p.refundedCents)} refunded</span>}</td>
                    <td className="py-3.5 pr-4"><StatusBadge status={p.status} /></td>
                    <td className="py-3.5">{p.invoice ? <a href={`/api/invoices/${p.invoice.number}`} target="_blank" rel="noreferrer" className="text-link">{p.invoice.number}</a> : <span className="text-muted">None</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export function ConnectionsTab({ user }: { user: User }) {
  const ids: [string, string | null][] = [["Rockstar licence", user.licenseId], ["Steam", user.steamHex], ["Cfx.re account", user.fivemIdentifier]];
  const linked = ids.some(([, v]) => v);
  return (
    <div className="grid max-w-4xl gap-14">
      <section>
        <H>Discord</H>
        <div className="mt-4 flex items-center gap-4 border-y py-4">
          {user.image && <Image src={user.image} alt="" width={44} height={44} className="h-11 w-11" unoptimized />}
          <div><p className="font-semibold">{user.discordTag ?? "Not connected"}</p><p className="tabular text-sm text-muted">{user.discordId ? `ID ${user.discordId}` : "Sign in with Discord to connect it."}</p></div>
        </div>
      </section>
      <section>
        <H>FiveM</H>
        <p className="mt-2 max-w-[60ch] leading-relaxed text-text/85">{linked ? "The city knows it is you. Changed PC or Rockstar account? Get a new code and link again." : "Link your game account so the city can give you your perks. You only do this once."}</p>
        {linked && <dl className="mt-5 border-t">{ids.map(([label, v]) => <div key={label} className="grid gap-1 border-b py-3 sm:grid-cols-[180px_1fr]"><dt className="text-muted">{label}</dt><dd className="tabular min-w-0 break-all">{v ?? "Not seen yet"}</dd></div>)}</dl>}
        <div className="mt-6"><LinkCode /></div>
      </section>
    </div>
  );
}

export async function ApplicationsTab({ user }: { user: User }) {
  const apps = await prisma.whitelistApplication.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  if (!apps.length) return <EmptyState title={user.whitelisted ? "You are on the whitelist" : "You have not applied yet"} action={!user.whitelisted && <Button asChild><Link href="/apply">Start your application</Link></Button>}>{user.whitelisted ? "Staff added you directly, so there is no application to show." : "It takes about 20 minutes and saves as you go."}</EmptyState>;
  return (
    <ul className="grid max-w-4xl gap-5">
      {apps.map((a) => (
        <li key={a.id} className="border bg-black p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-lg font-semibold">Sent {formatDateTime(a.createdAt)}</p><StatusBadge status={a.status} /></div>
          {a.reviewNote && a.status !== "PENDING" && <blockquote className="mt-4 whitespace-pre-line border-l-2 border-chrome-1/40 pl-4">{a.reviewNote}</blockquote>}
          {a.status === "CHANGES_REQUESTED" && <Button asChild className="mt-5"><Link href="/apply">Fix and send again</Link></Button>}
          <details className="mt-5 border-t pt-4"><summary className="cursor-pointer font-medium text-text">What you answered</summary>
            <dl className="mt-4 grid gap-4">{Object.entries(a.answers as Record<string, unknown>).filter(([k]) => k !== "rulesAgreed").map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{QUESTION_LABELS[k as keyof typeof QUESTION_LABELS] ?? k}</dt><dd className="mt-0.5 whitespace-pre-wrap break-words">{String(v)}</dd></div>)}</dl>
          </details>
        </li>
      ))}
    </ul>
  );
}

export async function SettingsTab({ user }: { user: User }) {
  const pending = await prisma.dataRequest.count({ where: { userId: user.id, type: "DELETION", status: "PENDING" } });
  return (
    <div className="grid max-w-4xl gap-14">
      <section><H>Email</H><div className="mt-5"><SettingsForm email={user.email ?? ""} emailUpdates={user.emailUpdates} emailNews={user.emailNews} /></div></section>
      <section className="border-t pt-10">
        <H>Your information</H>
        <p className="mb-6 mt-2 max-w-[60ch] leading-relaxed text-text/85">POPIA gives you the right to see what we hold about you and to have it deleted. The <Link href="/privacy" className="text-link">privacy policy</Link> explains the details.</p>
        <PrivacyTools deletionPending={pending > 0} />
      </section>
    </div>
  );
}
