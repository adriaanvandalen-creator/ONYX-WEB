import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { exportUser } from "@/lib/privacy";
import { prisma } from "@/lib/prisma";

export const POST = route({ auth: "user", limit: { scope: "export", max: 3, windowSeconds: 600 } }, async ({ user, ip }) => {
  const data = await exportUser(user);
  await prisma.dataRequest.create({ data: { userId: user.id, type: "EXPORT", status: "COMPLETED", completedAt: new Date() } });
  await audit({ actor: user, action: "privacy.exported", entity: "User", entityId: user.id, ip });
  return new Response(JSON.stringify(data, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="onyx-rp-my-data.json"', "Cache-Control": "no-store" } });
});
