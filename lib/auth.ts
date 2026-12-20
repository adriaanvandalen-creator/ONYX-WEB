import "server-only";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { compare, hash } from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import type { Adapter } from "next-auth/adapters";
import Credentials from "next-auth/providers/credentials";
import Discord, { type DiscordProfile } from "next-auth/providers/discord";
import { z } from "zod";
import { authConfig } from "./auth.config";
import { env } from "./env";
import { clientIp } from "./ip";
import { isStaff } from "./permissions";
import { prisma } from "./prisma";
import { rateLimit } from "./rate-limit";
import { claimStaffInvite } from "./team";

const credentialsSchema = z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200) });

class TooManyAttempts extends CredentialsSignin { code = "rate_limited"; }

/**
 * Players sign in with Discord. The seeded test player may use a password, but
 * only under `npm run dev` at a local address: a production build never allows it.
 */
export const testPlayerLogin = () => process.env.NODE_ENV === "development" && /^(localhost|127\.0\.0\.1|.+\.localhost)$/.test(new URL(env.APP_URL).hostname);

// Compared against when the email is unknown, so timing does not reveal which accounts exist.
let decoy: Promise<string> | undefined;

const avatar = (p: DiscordProfile) => (p.avatar ? `https://cdn.discordapp.com/avatars/${p.id}/${p.avatar}.png` : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(p.id) >> BigInt(22)) % BigInt(6))}.png`);

export const { handlers, auth, signIn, signOut, unstable_update: refreshSession } = NextAuth(() => ({
  ...authConfig,
  adapter: PrismaAdapter(prisma) as Adapter,
  providers: [
    ...(env.AUTH_DISCORD_ID && env.AUTH_DISCORD_SECRET
      ? [
          Discord({
            clientId: env.AUTH_DISCORD_ID,
            clientSecret: env.AUTH_DISCORD_SECRET,
            // Discord names itself in its reply (iss). Without this the library expects its own address and refuses every sign-in.
            issuer: "https://discord.com",
            authorization: { params: { scope: "identify email" } },
            // Discord emails count only once Discord has verified them.
            profile: (p: DiscordProfile) => ({ id: p.id, name: p.global_name ?? p.username, email: p.verified ? p.email : null, image: avatar(p) }),
          }),
        ]
      : []),
    Credentials({
      name: "Staff login",
      credentials: { email: {}, password: {} },
      async authorize(raw, request) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        const [byIp, byEmail] = await Promise.all([rateLimit(`login:ip:${clientIp(request.headers)}`, 10, 300), rateLimit(`login:email:${email}`, 5, 300)]);
        if (!byIp.ok || !byEmail.ok) throw new TooManyAttempts();
        const user = await prisma.user.findUnique({ where: { email } });
        decoy ??= hash("onyx-decoy-password", 12);
        const valid = await compare(password, user?.passwordHash ?? (await decoy));
        if (!valid || !user?.passwordHash || !(isStaff(user.role) || testPlayerLogin())) return null;
        return { id: user.id, name: user.name, email: user.email, image: user.image, role: user.role };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      if (token.uid) {
        const fresh = await prisma.user.findUnique({ where: { id: token.uid as string }, select: { role: true, anonymisedAt: true } });
        // Deleted or anonymised accounts lose their session on the next request.
        if (!fresh || fresh.anonymisedAt) return null;
        token.role = fresh.role;
      }
      return token;
    },
  },
  events: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "discord" || !profile || !user.id) return;
      const p = profile as unknown as DiscordProfile;
      const owner = env.OWNER_DISCORD_IDS.includes(p.id);
      await prisma.$transaction(async (tx) => {
        const saved = await tx.user.update({
          where: { id: user.id },
          data: { discordId: p.id, discordTag: p.username, name: p.global_name ?? p.username, image: avatar(p), ...(owner ? { role: "OWNER", customAccess: false, accessKeys: [] } : {}) },
        });
        await claimStaffInvite(tx, saved, p.id);
      });
    },
  },
}));

export const discordLoginEnabled = () => Boolean(env.AUTH_DISCORD_ID && env.AUTH_DISCORD_SECRET);
