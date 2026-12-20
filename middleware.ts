import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

/**
 * First gate. Pages and handlers check role and permission again against the
 * database, so a stale token can never do more than reach the second check.
 */
export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const role = req.auth?.user?.role;
  const staff = Boolean(role && role !== "PLAYER");
  if (pathname.startsWith("/api/dashboard")) {
    if (!role) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in first." } }, { status: 401 });
    if (!staff) return NextResponse.json({ error: { code: "FORBIDDEN", message: "Staff only." } }, { status: 403 });
    return;
  }
  if (!role) {
    const url = new URL("/signin", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith("/dashboard") && !staff) {
    // The cookie can be older than somebody's access. This route checks the database, then sends them on or away.
    const url = new URL("/api/staff-session", req.nextUrl.origin);
    url.searchParams.set("to", pathname);
    return NextResponse.redirect(url);
  }
});

export const config = { matcher: ["/dashboard/:path*", "/api/dashboard/:path*", "/account/:path*"] };
