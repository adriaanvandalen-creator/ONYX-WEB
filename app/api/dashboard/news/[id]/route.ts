import { revalidateTag } from "next/cache";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { saveNews } from "@/lib/dashboard/news";
import { prisma } from "@/lib/prisma";
import { newsSchema } from "@/lib/validation/dashboard";

export const PUT = route({ auth: "staff", permission: "canPublishNews", schema: newsSchema }, async ({ params, input, user, ip }) => saveNews(params.id, input, user, ip));
export const DELETE = route({ auth: "staff", permission: "canPublishNews" }, async ({ params, user, ip }) => {
  await prisma.$transaction(async (tx) => {
    const before = await tx.newsPost.delete({ where: { id: params.id } });
    await audit({ actor: user, action: "news.deleted", entity: "NewsPost", entityId: params.id, before, ip }, tx);
  });
  revalidateTag("news");
});
