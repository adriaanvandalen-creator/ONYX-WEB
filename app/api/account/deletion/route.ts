import { z } from "zod";
import { route } from "@/lib/api";
import { requestDeletion } from "@/lib/privacy";

export const POST = route({ auth: "user", schema: z.object({ reason: z.string().trim().max(500).optional() }), limit: { scope: "deletion", max: 3, windowSeconds: 600 } }, async ({ input, user, ip }) => {
  await requestDeletion(user, input.reason, ip);
  return { ok: true };
});
