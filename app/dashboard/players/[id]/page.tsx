import Link from "next/link";
import { notFound } from "next/navigation";
import { AccessDrawer, RemoveAccess } from "@/components/dashboard/access";
import { ActionButton, ActionDialog, EditForm } from "@/components/dashboard/forms";
import { Facts, PageHead, Panel } from "@/components/dashboard/ui";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { userName } from "@/lib/dashboard/tables";
import { formatDate, formatDateShort, formatZAR } from "@/lib/format";
import { accessLabels, canAssignRole } from "@/lib/permissions";
import { asList } from "@/lib/lists";
import { prisma } from "@/lib/prisma";
import { requireStaff, standardAccess } from "@/lib/session";

export const metadata = { title: "Player" };
const ROLES = [["PLAYER", "Player"], ["SUPPORT", "Support"], ["MODERATOR", "Moderator"], ["ADMIN", "Admin"], ["OWNER", "Owner"]] as const;

function List({ title, rows, empty }: { title: string; empty: string; rows: { id: string; href?: string; main: React.ReactNode; side: React.ReactNode }[] }) {
  return (
    <Panel title={title}>
      {rows.length === 0 ? <p className="text-muted">{empty}</p> : <ul>{rows.map((r) => <li key={r.id} className="flex items-center justify-between gap-4 border-t py-2.5 first:border-t-0"><span className="min-w-0 break-words">{r.href ? <Link href={r.href} className="text-link">{r.main}</Link> : r.main}</span><span className="flex shrink-0 items-center gap-3 text-muted">{r.side}</span></li>)}</ul>}
    </Panel>
  );
}

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { user: me, allowed } = await requireStaff("canViewPlayers");
  const { id } = await params;
  const p = await prisma.user.findUnique({
    where: { id },
    include: {
      subscriptions: { orderBy: { createdAt: "desc" }, include: { package: { select: { name: true } } } }, payments: { orderBy: { createdAt: "desc" }, take: 15, include: { invoice: { select: { number: true } } } }, carRequests: { orderBy: { createdAt: "desc" }, take: 15 },
      applications: { orderBy: { createdAt: "desc" }, take: 10 }, tickets: { orderBy: { createdAt: "desc" }, take: 15 }, dataRequests: { where: { type: "DELETION", status: "PENDING" } },
    },
  });
  if (!p || p.anonymisedAt) notFound();
  const url = `/api/dashboard/players/${p.id}`, linked = p.licenseId || p.steamHex || p.fivemIdentifier, ban = allowed("canBanUsers"), name = userName(p);
  const roles = ROLES.filter(([r]) => canAssignRole(me.role, p.role, r));
  return (
    <>
      <PageHead back={["/dashboard/players", "All players"]} title={<span className="flex flex-wrap items-center gap-3">{name}{p.role !== "PLAYER" && <Badge>{ROLES.find(([r]) => r === p.role)![1]}</Badge>}{p.whitelisted && <Badge tone="success">Whitelisted</Badge>}{p.bannedFromStore && <Badge tone="danger">Banned from the store</Badge>}</span>} action={<Button asChild variant="outline"><Link href={`/dashboard/players/${p.id}/view`}>See their account</Link></Button>}>Joined {formatDate(p.createdAt)}</PageHead>
      {p.dataRequests.length > 0 && (
        <Notice tone="gold" className="mb-6" title={`Asked us to delete this account on ${formatDate(p.dataRequests[0].createdAt)}`}>
          <p>POPIA expects this to be done within a reasonable time. Aim for 30 days.</p>
          {me.role === "OWNER" && p.role === "PLAYER" && <div className="mt-3"><ActionDialog button={{ label: "Delete this account", variant: "danger", size: "sm" }} danger phrase="DELETE" title={`Delete ${name}?`} description="This cancels the subscription and removes the player's details, applications, tickets and uploads for good. Invoices and payments stay, without a name on the account." confirm="Delete the account" url={url} body={{ action: "erase" }} done="Account deleted" next="/dashboard/players" /></div>}
        </Notice>
      )}
      {p.bannedFromStore && p.banReason && <Notice tone="danger" className="mb-6" title="Banned from the store">{p.banReason}</Notice>}
      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        <div className="grid content-start gap-5">
          <Panel title="Details"><Facts rows={[["Discord", p.discordTag], ["Discord ID", p.discordId], ["Email", p.email], ["Rockstar licence", p.licenseId], ["Steam", p.steamHex], ["Cfx.re account", p.fivemIdentifier]]} /></Panel>
          {allowed("canManageSubscriptions") && <List title="Subscriptions" empty="Never subscribed." rows={p.subscriptions.map((s) => ({ id: s.id, href: `/dashboard/subscriptions/${s.id}`, main: s.package.name, side: <>{formatZAR(s.chargedAmountCents)}<StatusBadge status={s.status} /></> }))} />}
          {allowed("canViewRevenue") && <List title="Payments" empty="No payments." rows={p.payments.map((x) => ({ id: x.id, main: <>{formatZAR(x.amountCents)} <span className="text-muted">{formatDateShort(x.createdAt)}</span></>, side: <>{x.invoice && <a href={`/api/invoices/${x.invoice.number}`} target="_blank" rel="noreferrer" className="text-link">{x.invoice.number}</a>}<StatusBadge status={x.status} /></> }))} />}
          {allowed("canApproveCars") && <List title="Car requests" empty="No car requests." rows={p.carRequests.map((c) => ({ id: c.id, main: c.carName, side: <>{formatDateShort(c.createdAt)}<StatusBadge status={c.status} /></> }))} />}
          {allowed("canReviewApplications") && <List title="Applications" empty="Has not applied." rows={p.applications.map((a) => ({ id: a.id, href: `/dashboard/applications/${a.id}`, main: `Sent ${formatDateShort(a.createdAt)}`, side: <StatusBadge status={a.status} /> }))} />}
          {allowed("canHandleTickets") && <List title="Tickets" empty="No tickets." rows={p.tickets.map((t) => ({ id: t.id, href: `/dashboard/tickets/${t.id}`, main: `#${t.number} ${t.subject}`, side: <StatusBadge status={t.status} /> }))} />}
        </div>
        <div className="grid content-start gap-5">
          <Panel title="Staff notes"><EditForm fields={[{ name: "notes", label: "Only staff can read this", type: "textarea", rows: 6 }]} body={{ action: "notes" }} values={{ notes: p.staffNotes ?? "" }} url={url} done="Notes saved" submit="Save notes" /></Panel>
          {(allowed("canReviewApplications") || ban) && (
            <Panel title="Access">
              <div className="grid gap-5">
                {allowed("canReviewApplications") && <div><p className="mb-2.5 text-muted">{p.whitelisted ? "Can join the city." : "Not on the whitelist yet."}</p><ActionButton button={{ label: p.whitelisted ? "Take off the whitelist" : "Add to the whitelist" }} url={url} body={{ action: "whitelist", whitelisted: !p.whitelisted }} done={p.whitelisted ? "Removed from the whitelist" : "Added to the whitelist"} /></div>}
                {ban && linked && <div className="border-t pt-5"><p className="mb-2.5 text-muted">Unlink when somebody changes accounts or linked the wrong one. Their perks stop in the city until they link again.</p><ActionDialog button={{ label: "Unlink FiveM" }} danger phrase="UNLINK" title="Unlink the FiveM account?" description={`${name} has to type a new link code in the city to get their perks back.`} confirm="Unlink" url={url} body={{ action: "unlink" }} done="FiveM account unlinked" /></div>}
                {ban && p.role === "PLAYER" && <div className="border-t pt-5">{p.bannedFromStore ? <ActionButton button={{ label: "Lift the store ban" }} url={url} body={{ action: "unban" }} done="Ban lifted" /> : <><p className="mb-2.5 text-muted">A store ban blocks new subscriptions and car requests. It does not ban them from the city.</p><ActionDialog button={{ label: "Ban from the store", variant: "danger" }} danger phrase="BAN" title={`Ban ${name} from the store?`} description="A running subscription keeps going until you cancel it." confirm="Ban from the store" url={url} body={{ action: "ban" }} fields={[{ name: "reason", label: "Reason", type: "textarea", rows: 2, required: true, hint: "Only staff can see this." }]} values={{ reason: "" }} done="Player banned from the store" /></>}</div>}
              </div>
            </Panel>
          )}
          {me.role === "OWNER" && me.id !== p.id && (
            <Panel title="Dashboard access">
              <p className="mb-4 text-muted">{p.role === "PLAYER" ? `${name} cannot open this dashboard.` : p.role === "OWNER" ? "Sees and changes everything." : p.customAccess ? `May open: ${accessLabels(asList(p.accessKeys)).join(", ")}.` : `Has everything the ${ROLES.find(([r]) => r === p.role)![1]} role allows.`}</p>
              <div className="flex flex-wrap gap-2.5"><AccessDrawer button={p.role === "PLAYER" ? "Give access" : "Change access"} title={`What ${name} may open`} url={`/api/dashboard/team/${p.id}`} method="PUT" access={{ role: p.role, customAccess: p.customAccess, accessKeys: asList(p.accessKeys) }} standard={await standardAccess()} />{p.role !== "PLAYER" && <RemoveAccess name={name} url={`/api/dashboard/team/${p.id}`} />}</div>
            </Panel>
          )}
          {me.role !== "OWNER" && !p.customAccess && allowed("canEditSettings") && me.id !== p.id && roles.length > 1 && (
            <Panel title="Dashboard role"><p className="mb-4 text-muted">Anything above Player can open this dashboard. What each role may do is under Settings.</p><ActionDialog button={{ label: "Change the role" }} title={`Change the role of ${name}`} description="It applies on their next click." confirm="Change the role" url={url} body={{ action: "role" }} fields={[{ name: "role", label: "Role", type: "select", options: roles.map(([k, l]) => [k, l]) }]} values={{ role: p.role }} done="Role changed" /></Panel>
          )}
        </div>
      </div>
    </>
  );
}
