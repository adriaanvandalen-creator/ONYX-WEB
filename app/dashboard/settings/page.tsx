import { Check, X } from "lucide-react";
import Link from "next/link";
import { ActionButton, EditForm } from "@/components/dashboard/forms";
import { PermissionMatrix } from "@/components/dashboard/permission-matrix";
import { Facts, LinkTabs, PageHead, Panel } from "@/components/dashboard/ui";
import { getLastCron } from "@/lib/dashboard/overview";
import { SETTINGS_TABS } from "@/lib/dashboard/settings-fields";
import { discordLoginEnabled } from "@/lib/auth";
import { botConfigured } from "@/lib/discord";
import { env } from "@/lib/env";
import { formatDateTime } from "@/lib/format";
import { providerStatus } from "@/lib/payments";
import { EDITABLE_ROLES, PERMISSION_KEYS, can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getPermissionRows, requireStaff } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/storage";

export const metadata = { title: "Settings" };
const State = ({ on, yes = "Connected", no }: { on: boolean; yes?: string; no: string }) => <span className="flex items-start gap-2">{on ? <Check className="mt-1 h-4 w-4 shrink-0 text-success" aria-hidden /> : <X className="mt-1 h-4 w-4 shrink-0 text-danger" aria-hidden />}{on ? yes : no}</span>;

async function System() {
  const [cron, packages] = await Promise.all([getLastCron(), prisma.package.findMany({ where: { archivedAt: null }, orderBy: { sortOrder: "asc" }, select: { name: true, discordRoleId: true } })]);
  const p = providerStatus();
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel title="Connections">
        <p className="mb-3 text-muted">Keys live on the server, never on this page. The README explains where to add each one.</p>
        <Facts rows={[["Discord sign-in", <State key="a" on={discordLoginEnabled()} no="Keys are missing" />], ["Discord bot", <State key="b" on={botConfigured()} no="Token or server ID is missing" />], ["PayFast", <State key="c" on={p.payfast} no="Keys are missing" />], ["Paystack", <State key="d" on={p.paystack} no="Key is missing" />], ["Email", <State key="e" on={Boolean(env.RESEND_API_KEY || env.SMTP_HOST)} no="Not set up. Emails are only written to the log" />], ["Game server key", <State key="f" on={Boolean(env.SERVER_API_KEY)} yes="Set" no="Missing. The game server cannot check perks" />], ["Nightly job key", <State key="g" on={Boolean(env.CRON_SECRET)} yes="Set" no="Missing" />]]} />
      </Panel>
      <div className="grid content-start gap-5">
        <Panel title="Nightly job" action={<ActionButton button={{ label: "Run it now", size: "sm" }} url="/api/dashboard/reconcile" done="The job ran" />}>
          <p className="mb-3 text-muted">Ends expired subscriptions, resets car requests, publishes scheduled posts and corrects Discord roles.</p>
          {cron ? <Facts rows={[["Last run", formatDateTime(cron.at)], ["Result", <State key="r" on={cron.ok} yes={`Finished in ${(cron.ms / 1000).toFixed(1)} seconds`} no={cron.error ?? "Failed"} />], ...(cron.report ? ([["Subscriptions ended", cron.report.expired], ["Car requests reset", cron.report.allowancesReset], ["Posts published", cron.report.postsPublished], ["Roles corrected", cron.report.rolesSynced], ["Roles that failed", cron.report.rolesFailed]] as [string, number][]).map(([k, v]) => [k, String(v)] as [string, string]) : [])]} /> : <p>It has not run yet.</p>}
        </Panel>
        <Panel title="Discord role for each package" action={<Link href="/dashboard/packages" className="text-link">Edit packages</Link>}><Facts rows={packages.map((x) => [x.name, x.discordRoleId ?? undefined])} /></Panel>
      </div>
    </div>
  );
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { user } = await requireStaff("canEditSettings");
  const { tab: raw } = await searchParams, base = "/dashboard/settings";
  const tabs = [...SETTINGS_TABS.map((t) => [t.key, t.label]), ["roles", "Roles"], ["system", "System"]];
  const tab = tabs.some(([k]) => k === raw) ? raw! : "general", current = SETTINGS_TABS.find((t) => t.key === tab);
  const [settings, rows] = await Promise.all([getSettings(), getPermissionRows()]);
  const values = (group: keyof typeof settings) => {
    const v = { ...(settings[group] as Record<string, unknown>) };
    if (group === "seo") v.ogImage = settings.seo.ogImage ? { ref: settings.seo.ogImage, url: mediaUrl(settings.seo.ogImage) } : null;
    return v;
  };
  return (
    <>
      <PageHead title="Settings" />
      <LinkTabs label="Settings" current={tab} tabs={tabs.map(([key, label]) => ({ key, label, href: key === "general" ? base : `${base}?tab=${key}` }))} />
      {current && <div className="grid max-w-4xl gap-5">{current.sections.map((s) => <Panel key={s.group} title={s.title}>{s.intro && <p className="-mt-2 mb-5 text-muted">{s.intro}</p>}<EditForm fields={s.fields} values={values(s.group)} url={`/api/dashboard/settings/${s.group}`} method="PUT" done="Settings saved" /></Panel>)}</div>}
      {tab === "roles" && (
        <div className="max-w-4xl"><p className="mb-4 text-muted">What each role may do. Owners can do everything. {user.role === "OWNER" ? <>Changes apply on the next click. To choose pages for one person, use <Link href="/dashboard/team" className="text-link">Staff access</Link>.</> : "Only an owner can change this table."}</p><PermissionMatrix locked={user.role !== "OWNER"} initial={Object.fromEntries(EDITABLE_ROLES.flatMap((r) => PERMISSION_KEYS.map((k) => [`${r}.${k}`, can(r, k, rows)])))} /></div>
      )}
      {tab === "system" && <System />}
    </>
  );
}
