import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { postEmbed } from "@/lib/discord";
import { runEffects } from "@/lib/effects";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { assertOwnUploads } from "@/lib/storage";
import { gallerySubmitSchema } from "@/lib/validation/public";

export const POST = route({ auth: "user", schema: gallerySubmitSchema, limit: { scope: "gallery", max: 5, windowSeconds: 60 } }, async ({ input, user, ip }) => {
  await assertOwnUploads([input.image], user.id);
  if ((await prisma.galleryItem.count({ where: { userId: user.id, status: "PENDING" } })) >= 10) throw new AppError("CONFLICT", "You already have 10 shots waiting for approval. Give staff a moment to catch up.");
  const file = await prisma.upload.findUnique({ where: { key: input.image.slice("media:".length) } });
  const item = await prisma.galleryItem.create({ data: { title: input.title, category: input.category, imageUrl: input.image, width: file?.width ?? 1600, height: file?.height ?? 900, credit: user.discordTag ?? user.name, userId: user.id, status: "PENDING" } });
  await audit({ actor: user, action: "gallery.submitted", entity: "GalleryItem", entityId: item.id, after: { title: item.title }, ip });
  await runEffects([{ name: "discord.gallery", run: () => postEmbed("staff", { title: `New gallery shot: ${item.title}`, url: `${env.APP_URL}/dashboard/gallery`, fields: [{ name: "From", value: user.discordTag ?? user.name ?? "-" }] }) }]);
  return { ok: true };
});
