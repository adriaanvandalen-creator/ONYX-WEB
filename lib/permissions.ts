import type { Role } from "@prisma/client";
import { asList } from "./lists";

export const PERMISSIONS = {
  canManageProducts: "Create and edit packages and perks",
  canManagePromos: "Create and edit promo codes",
  canManageSubscriptions: "Extend, comp, cancel and migrate subscriptions",
  canViewRevenue: "See payments and revenue figures",
  canRefund: "Refund payments",
  canViewPlayers: "Search players and open their profiles",
  canBanUsers: "Ban players from the store and unlink accounts",
  canApproveCars: "Handle car requests",
  canReviewApplications: "Review whitelist applications",
  canHandleTickets: "Answer support tickets",
  canEditRules: "Edit rules",
  canPublishNews: "Write and publish news",
  canManageGallery: "Add, approve and edit gallery photos",
  canManageContent: "Edit features, FAQs and staff cards",
  canEditSettings: "Change site settings",
  canViewAudit: "Read the audit log",
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;
export const PERMISSION_KEYS = Object.keys(PERMISSIONS) as PermissionKey[];
export const STAFF_ROLES: Role[] = ["SUPPORT", "MODERATOR", "ADMIN", "OWNER"];
/** Roles whose permissions can be edited. OWNER is always allowed everything. */
export const EDITABLE_ROLES: Role[] = ["ADMIN", "MODERATOR", "SUPPORT"];

const mod: PermissionKey[] = ["canViewPlayers", "canApproveCars", "canReviewApplications", "canHandleTickets", "canEditRules", "canPublishNews", "canManageGallery", "canManageContent"];
export const DEFAULT_PERMISSIONS: Record<Role, PermissionKey[]> = {
  OWNER: PERMISSION_KEYS,
  ADMIN: [...mod, "canManageProducts", "canManagePromos", "canManageSubscriptions", "canViewRevenue", "canBanUsers", "canViewAudit"],
  MODERATOR: mod,
  SUPPORT: ["canViewPlayers", "canHandleTickets", "canApproveCars"],
  PLAYER: [],
};

/**
 * The same permissions in the order of the dashboard menu, for choosing what one
 * person may open. `needs` marks an extra action that lives on another page.
 */
export const ACCESS_GROUPS: { title: string; items: { key: PermissionKey; label: string; needs?: PermissionKey }[] }[] = [
  { title: "Players", items: [
    { key: "canApproveCars", label: "Car requests" }, { key: "canReviewApplications", label: "Applications" }, { key: "canHandleTickets", label: "Tickets" },
    { key: "canViewPlayers", label: "Players" }, { key: "canBanUsers", label: "Ban from the store and unlink accounts", needs: "canViewPlayers" },
  ] },
  { title: "Store", items: [
    { key: "canManageProducts", label: "Packages" }, { key: "canManageSubscriptions", label: "Subscriptions" },
    { key: "canViewRevenue", label: "Payments and income" }, { key: "canRefund", label: "Give refunds", needs: "canViewRevenue" }, { key: "canManagePromos", label: "Promo codes" },
  ] },
  { title: "Website", items: [
    { key: "canPublishNews", label: "News" }, { key: "canEditRules", label: "Rules" }, { key: "canManageGallery", label: "Gallery" }, { key: "canManageContent", label: "Features, FAQs and staff cards" },
  ] },
  { title: "System", items: [{ key: "canEditSettings", label: "Settings" }, { key: "canViewAudit", label: "Audit log" }] },
];
const ACCESS_ITEMS = ACCESS_GROUPS.flatMap((g) => g.items);

/** Drops unknown keys and adds the page that an extra action needs. */
export function cleanAccess(keys: readonly string[]): PermissionKey[] {
  const on = new Set<string>(keys);
  for (const i of ACCESS_ITEMS) if (i.needs && on.has(i.key)) on.add(i.needs);
  return PERMISSION_KEYS.filter((k) => on.has(k));
}
export const accessLabels = (keys: readonly string[]) => ACCESS_ITEMS.filter((i) => keys.includes(i.key)).map((i) => i.label);

export type PermissionRow = { role: Role; key: string; allowed: boolean };

/** Pure check for a role. Stored rows win over defaults; OWNER always passes and PLAYER never does. */
export function can(role: Role, key: PermissionKey, rows: PermissionRow[]): boolean {
  if (role === "OWNER") return true;
  if (role === "PLAYER") return false;
  const row = rows.find((r) => r.role === role && r.key === key);
  return row ? row.allowed : DEFAULT_PERMISSIONS[role].includes(key);
}

export interface Access { role: Role; customAccess?: boolean; accessKeys?: unknown }
/** Pure check for a person. Their own list, when an owner made one, replaces what their role allows. */
export function canUser(who: Access, key: PermissionKey, rows: PermissionRow[]): boolean {
  if (who.customAccess && who.role !== "OWNER" && who.role !== "PLAYER") return asList(who.accessKeys).includes(key);
  return can(who.role, key, rows);
}

const RANK: Record<Role, number> = { PLAYER: 0, SUPPORT: 1, MODERATOR: 2, ADMIN: 3, OWNER: 4 };
export const isStaff = (role: Role) => RANK[role] > 0;
/** Staff can only change the role of someone below them, to a role below their own. Owners can do anything. */
export function canAssignRole(actor: Role, target: Role, next: Role) {
  return actor === "OWNER" || (RANK[actor] > RANK[target] && RANK[actor] > RANK[next]);
}
