import { ActionDialog } from "@/components/dashboard/forms";
import { DataTable } from "@/components/dashboard/data-table";
import { LinkTabs, PageHead, Person } from "@/components/dashboard/ui";
import { StatusBadge } from "@/components/ui/badge";
import type { Params } from "@/lib/dashboard/tables";
import { formatDateTime, formatZAR } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Payments" };

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const { allowed } = await requireStaff("canViewRevenue");
  const sp = await searchParams, orders = sp.tab === "orders", base = "/dashboard/payments";
  return (
    <>
      <PageHead title="Payments">{orders ? "Every checkout that was started, also the ones nobody finished." : "Money that came in, money that failed and money you paid back."}</PageHead>
      <LinkTabs label="Payments" current={orders ? "orders" : "payments"} tabs={[{ key: "payments", label: "Payments", href: base }, { key: "orders", label: "Orders", href: `${base}?tab=orders` }]} />
      {orders ? (
        <DataTable table="orders" base={base} sp={sp} empty="Nobody has started a checkout yet." cells={{ date: (o) => formatDateTime(o.createdAt), player: (o) => <Person user={o.user} />, reference: (o) => <span className="tabular text-sm">{o.reference}</span>, amount: (o) => formatZAR(o.amountCents), status: (o) => <StatusBadge status={o.status} /> }} />
      ) : (
        <DataTable
          table="payments" base={base} sp={sp} empty="No payments yet."
          cells={{
            date: (p) => formatDateTime(p.createdAt), player: (p) => <Person user={p.user} />, amount: (p) => formatZAR(p.amountCents), refunded: (p) => (p.refundedCents ? formatZAR(p.refundedCents) : ""),
            status: (p) => <span title={p.failureReason ?? p.refundReason ?? undefined}><StatusBadge status={p.status} /></span>, provider: (p) => <span className="block max-w-[15rem] truncate text-sm text-muted" title={p.providerRef}>{p.provider} {p.providerRef}</span>,
            invoice: (p) => p.invoice && <a href={`/api/invoices/${p.invoice.number}`} target="_blank" rel="noreferrer" className="text-link whitespace-nowrap">{p.invoice.number}</a>,
          }}
          actions={(p) => allowed("canRefund") && ["SUCCEEDED", "PARTIALLY_REFUNDED"].includes(p.status) && (
            <ActionDialog
              button={{ label: "Refund", size: "sm" }} danger title={`Refund ${p.user.name ?? "this player"}`} phrase="REFUND" confirm="Send the refund" url={`/api/dashboard/payments/${p.id}/refund`} done="Refund sent"
              description={`The money goes back to the card it came from. You can refund up to ${formatZAR(p.amountCents - p.refundedCents)}.`}
              fields={[{ name: "amount", label: "Amount in rand", required: true }, { name: "reason", label: "Reason", type: "textarea", rows: 2, required: true, hint: "The player sees this in their email." }, ...(p.subscription && !p.subscription.endedAt ? [{ name: "endSubscription", label: "End the subscription too", type: "switch" as const, hint: "Perks stop at once." }] : [])]}
              values={{ amount: ((p.amountCents - p.refundedCents) / 100).toFixed(2), reason: "", endSubscription: false }}
            />
          )}
        />
      )}
    </>
  );
}
