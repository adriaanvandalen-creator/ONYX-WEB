import { notFound } from "next/navigation";
import { ActionButton, ActionDialog } from "@/components/dashboard/forms";
import { Facts, PageHead, Panel, Person } from "@/components/dashboard/ui";
import { StatusBadge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/misc";
import { botConfigured } from "@/lib/discord";
import { INTERVAL_LABEL, formatDate, formatDateTime, formatZAR } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Subscription" };
const REASON = { name: "reason", label: "Reason", type: "textarea", rows: 2, required: true, hint: "Kept in the audit log." } as const;

export default async function SubscriptionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("canManageSubscriptions");
  const { id } = await params;
  const s = await prisma.subscription.findUnique({ where: { id }, include: { user: true, package: true, payments: { orderBy: { createdAt: "desc" }, take: 30, include: { invoice: { select: { number: true } } } }, carRequests: { orderBy: { createdAt: "desc" }, take: 10 } } });
  if (!s) notFound();
  const url = `/api/dashboard/subscriptions/${s.id}`, live = s.status === "ACTIVE" || s.status === "PAST_DUE", until = formatDate(s.currentPeriodEnd);
  const moved = live && s.chargedAmountCents !== s.package.priceCents, bot = botConfigured();
  return (
    <>
      <PageHead back={["/dashboard/subscriptions", "All subscriptions"]} title={<span className="flex flex-wrap items-center gap-4">{s.package.name} <StatusBadge status={s.status} /></span>}><Person user={s.user} /></PageHead>
      {moved && (
        <Notice tone="gold" className="mb-6" title={`Pays ${formatZAR(s.chargedAmountCents)}, the package now costs ${formatZAR(s.package.priceCents)}`}>
          <p>Price changes never touch people who already subscribe. You can move this player over by hand.</p>
          <div className="mt-3"><ActionDialog button={{ label: "Move to the new price", size: "sm" }} title={`Charge ${formatZAR(s.package.priceCents)} from now on?`} description={`The next payment on ${until} becomes ${formatZAR(s.package.priceCents)} instead of ${formatZAR(s.chargedAmountCents)}. Tell the player before you do this.`} confirm="Move to the new price" url={url} body={{ action: "migrate" }} done="Price updated" /></div>
        </Notice>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Details">
          <Facts rows={[
            ["Pays", `${formatZAR(s.chargedAmountCents)} ${INTERVAL_LABEL[s.interval]}`],
            [s.cancelAtPeriodEnd || !live ? "Ends" : "Renews", formatDate(s.endedAt ?? s.currentPeriodEnd)],
            ["Started", formatDate(s.createdAt)],
            ["Car requests", s.carsAllowance ? `${s.carsUsed} of ${s.carsAllowance} used. Resets ${formatDate(s.allowanceResetAt)}` : "None in this package"],
            ["Walk-in MLO", s.mloGranted ? "Switched on" : "No"],
            ["Discord role", s.roleAssigned ? "Given" : s.package.discordRoleId ? "Not given yet" : "This package has no role"],
            ["Gateway", `${s.provider} ${s.providerSubscriptionId ?? ""}`],
            ...(s.cancelReason ? [["Cancelled because", s.cancelReason] as [string, string]] : []),
          ]} />
        </Panel>
        <Panel title="Change this subscription">
          <div className="grid gap-6">
            {live && <div><p className="mb-3 text-muted">Free days are added to the end. The player is not charged for them.</p><ActionDialog button={{ label: "Add free days" }} title="Add free days" description={`It ends on ${until} now.`} confirm="Add days" url={url} body={{ action: "comp" }} fields={[{ name: "days", label: "Days", type: "number", required: true }, REASON]} values={{ days: "7", reason: "" }} done="Days added" /></div>}
            <div className="flex flex-wrap gap-2.5">
              <ActionButton button={{ label: "Send the last invoice again" }} url={url} body={{ action: "resend-invoice" }} done="Invoice sent" />
              {bot && s.package.discordRoleId && <><ActionButton button={{ label: "Give the Discord role" }} url={url} body={{ action: "sync-role" }} done="Roles updated" /><ActionButton button={{ label: "Take the role away", variant: "ghost" }} url={url} body={{ action: "remove-role" }} done="Role removed" /></>}
            </div>
            {!bot && <p className="text-muted">Discord roles need the bot. Add its token on the server first.</p>}
            {live && (
              <div className="flex flex-wrap gap-2.5 border-t pt-5">
                {!s.cancelAtPeriodEnd && <ActionDialog button={{ label: "Cancel at the end of the period", variant: "danger" }} danger title="Stop this subscription from renewing?" description={`The player keeps everything until ${until} and is not charged again.`} phrase="CANCEL" confirm="Stop renewing" url={url} body={{ action: "cancel" }} fields={[REASON]} values={{ reason: "" }} done="Subscription cancelled" />}
                <ActionDialog button={{ label: "End right now", variant: "danger" }} danger title="End this subscription now?" description="Perks, car requests and the Discord role stop at once. Nothing is refunded. Refund the payment separately if you need to." phrase="END" confirm="End it now" url={url} body={{ action: "end" }} fields={[REASON]} values={{ reason: "" }} done="Subscription ended" />
              </div>
            )}
          </div>
        </Panel>
        <Panel title="Payments" className="lg:col-span-2">
          {s.payments.length === 0 ? <p className="text-muted">No payments yet.</p> : (
            <div className="relative overflow-x-auto"><table className="w-full min-w-[640px] text-left"><thead className="text-sm text-muted"><tr>{["Date", "Amount", "Refunded", "Status", "Invoice"].map((h) => <th key={h} scope="col" className="py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
              <tbody>{s.payments.map((p) => <tr key={p.id} className="border-t"><td className="py-2.5 pr-4">{formatDateTime(p.createdAt)}</td><td className="tabular pr-4">{formatZAR(p.amountCents)}</td><td className="tabular pr-4">{p.refundedCents ? formatZAR(p.refundedCents) : ""}</td><td className="pr-4"><StatusBadge status={p.status} />{p.failureReason && <span className="ml-2 text-sm text-muted">{p.failureReason}</span>}</td><td>{p.invoice && <a href={`/api/invoices/${p.invoice.number}`} target="_blank" rel="noreferrer" className="text-link">{p.invoice.number}</a>}</td></tr>)}</tbody></table></div>
          )}
        </Panel>
      </div>
    </>
  );
}
