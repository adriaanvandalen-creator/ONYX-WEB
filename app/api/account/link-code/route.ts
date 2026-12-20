import { route } from "@/lib/api";
import { createLinkCode } from "@/lib/entitlements";

export const POST = route({ auth: "user", limit: { scope: "link-code", max: 5, windowSeconds: 60 } }, async ({ user }) => {
  const c = await createLinkCode(user.id);
  return { code: c.code, expiresAt: c.expiresAt.toISOString() };
});
