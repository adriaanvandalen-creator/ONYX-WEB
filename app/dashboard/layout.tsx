import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardNav, type NavGroup } from "@/components/dashboard/nav";
import { getQueues } from "@/lib/dashboard/overview";
import type { PermissionKey } from "@/lib/permissions";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Dashboard", template: "%s | ONYX RP dashboard" }, robots: { index: false, follow: false } };

const ROLE = { OWNER: "Owner", ADMIN: "Admin", MODERATOR: "Moderator", SUPPORT: "Support", PLAYER: "Player" };

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, allowed } = await requireStaff();
  const q = await getQueues();
  const all: [string, [string, string, string, PermissionKey | null, number?][]][] = [
    ["", [["overview", "Overview", "/dashboard", null]]],
    ["Players", [["cars", "Car requests", "/dashboard/car-requests", "canApproveCars", q.cars], ["applications", "Applications", "/dashboard/applications", "canReviewApplications", q.applications], ["tickets", "Tickets", "/dashboard/tickets", "canHandleTickets", q.tickets], ["players", "Players", "/dashboard/players", "canViewPlayers", allowed("canViewPlayers") ? q.deletions : 0]]],
    ["Store", [["packages", "Packages", "/dashboard/packages", "canManageProducts"], ["subscriptions", "Subscriptions", "/dashboard/subscriptions", "canManageSubscriptions"], ["payments", "Payments", "/dashboard/payments", "canViewRevenue"], ["promos", "Promo codes", "/dashboard/promo-codes", "canManagePromos"]]],
    ["Website", [["news", "News", "/dashboard/news", "canPublishNews"], ["rules", "Rules", "/dashboard/rules", "canEditRules"], ["gallery", "Gallery", "/dashboard/gallery", "canManageGallery", q.gallery], ["staff", "Staff page", "/dashboard/staff", "canManageContent"], ["content", "Features and FAQs", "/dashboard/content", "canManageContent"]]],
    ["System", [...(user.role === "OWNER" ? [["team", "Staff access", "/dashboard/team", null] as [string, string, string, null]] : []), ["settings", "Settings", "/dashboard/settings", "canEditSettings"], ["audit", "Audit log", "/dashboard/audit-log", "canViewAudit"]]],
  ];
  const groups: NavGroup[] = all.map(([title, items]) => ({ title, items: items.filter((i) => !i[3] || allowed(i[3])).map(([key, label, href, , count]) => ({ key, label, href, count })) })).filter((g) => g.items.length);
  return (
    <div className="min-h-svh lg:flex">
      <DashboardNav groups={groups} name={user.name ?? user.email ?? "Staff"} role={user.customAccess ? "Staff" : ROLE[user.role]} />
      <main id="main" className="min-w-0 flex-1 px-5 pb-20 pt-8 text-base sm:px-8 xl:px-10"><div className="mx-auto max-w-[1400px]">{children}</div></main>
    </div>
  );
}
