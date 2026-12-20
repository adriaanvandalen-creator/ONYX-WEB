import "server-only";
import type { User } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { AppError } from "./errors";
import { PERMISSION_KEYS, can, canUser, isStaff, type Access, type PermissionKey, type PermissionRow } from "./permissions";
import { prisma } from "./prisma";

/** The signed-in user straight from the database, so bans and role changes apply at once. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  return user && !user.anonymisedAt ? user : null;
});

export const getPermissionRows = unstable_cache(async (): Promise<PermissionRow[]> => prisma.permission.findMany({ select: { role: true, key: true, allowed: true } }), ["permissions"], { tags: ["permissions"], revalidate: 300 });

export async function hasPermission(who: Access, key: PermissionKey) {
  return canUser(who, key, await getPermissionRows());
}

/** What each editable role may do right now, for showing next to a person's own list. */
export async function standardAccess() {
  const rows = await getPermissionRows();
  const of = (role: "SUPPORT" | "MODERATOR" | "ADMIN") => PERMISSION_KEYS.filter((k) => can(role, k, rows));
  return { SUPPORT: of("SUPPORT"), MODERATOR: of("MODERATOR"), ADMIN: of("ADMIN") };
}

/** For pages: send visitors to sign in, then back. */
export async function requireUser(returnTo: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?callbackUrl=${encodeURIComponent(returnTo)}`);
  return user;
}

export interface Staff { user: User; allowed: (key: PermissionKey) => boolean }

/** For dashboard pages. Re-checks role and permission on the server, whatever middleware decided. */
export async function requireStaff(key?: PermissionKey): Promise<Staff> {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?callbackUrl=/dashboard");
  if (!isStaff(user.role)) redirect("/");
  const rows = await getPermissionRows();
  const allowed = (k: PermissionKey) => canUser(user, k, rows);
  if (key && !allowed(key)) redirect("/dashboard?denied=1");
  return { user, allowed };
}

/** For route handlers: throws instead of redirecting. */
export async function assertStaff(key?: PermissionKey) {
  const user = await getCurrentUser();
  if (!user) throw new AppError("UNAUTHENTICATED", "Sign in first.");
  if (!isStaff(user.role)) throw new AppError("FORBIDDEN", "Staff only.");
  if (key && !(await hasPermission(user, key))) throw new AppError("FORBIDDEN", "You do not have access to that.");
  return user;
}
