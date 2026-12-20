import type { NextAuthConfig } from "next-auth";
import type { Role } from "@prisma/client";

const secure = (process.env.APP_URL ?? "").startsWith("https://");
// Without this, sign-in sends people to the address the server listens on (0.0.0.0 in Docker), not the public one.
if (process.env.APP_URL && !process.env.AUTH_URL) process.env.AUTH_URL = process.env.APP_URL;

/** Edge-safe half of the auth setup: no database. middleware.ts uses this on its own. */
export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt", maxAge: 30 * 24 * 3600, updateAge: 24 * 3600 },
  pages: { signIn: "/signin", error: "/signin" },
  cookies: {
    sessionToken: { name: `${secure ? "__Secure-" : ""}onyx.session`, options: { httpOnly: true, sameSite: "lax", path: "/", secure } },
  },
  providers: [],
  callbacks: {
    session({ session, token }) {
      session.user.id = (token.uid as string) ?? "";
      session.user.role = (token.role as Role) ?? "PLAYER";
      return session;
    },
  },
} satisfies NextAuthConfig;
