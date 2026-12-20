import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { getCurrentUser } from "@/lib/session";
import { discordWay } from "@/lib/whitelist-invite";

export const dynamic = "force-dynamic";

/** The "Join our Discord" button of an approved player. Always lands on an invite that still works. */
export async function GET() {
  const to = (url: string) => NextResponse.redirect(new URL(url, env.APP_URL));
  const user = await getCurrentUser();
  if (!user) return to("/signin?callbackUrl=%2Fapply");
  if (!user.whitelisted) return to("/apply");
  if (!(await rateLimit(`discord-invite:${user.id}`, 10, 300)).ok) return to("/apply?invite=failed");
  const way = await discordWay(user);
  if (way.state === "member") return to(`https://discord.com/channels/${env.DISCORD_GUILD_ID}`);
  return to(way.state === "invite" ? way.url : "/apply?invite=failed");
}
