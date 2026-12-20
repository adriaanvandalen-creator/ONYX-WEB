import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@/lib/auth";
import { env } from "@/lib/env";
import { isStaff } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";

/**
 * The sign-in cookie still says "player" right after somebody is given access.
 * Middleware sends them here: staff get a fresh cookie and go on, others go home.
 */
export async function GET(req: NextRequest) {
  const to = req.nextUrl.searchParams.get("to") ?? "";
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role)) return NextResponse.redirect(new URL("/", env.APP_URL));
  await refreshSession({});
  return NextResponse.redirect(new URL(/^\/dashboard(\/[\w/-]*)?$/.test(to) ? to : "/dashboard", env.APP_URL));
}
