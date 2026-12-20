import { revalidateTag } from "next/cache";
import { galleryDecision } from "@/emails/templates";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { sendDm } from "@/lib/discord";
import { runEffects } from "@/lib/effects";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { galleryReviewSchema } from "@/lib/validation/dashboard";

export const POST = route({ auth: "staff", permission: "canManageGallery", schema: galleryReviewSchema }, async ({ params, input, user, ip }) => {
  const item = await prisma.galleryItem.findUnique({ where: { id: params.id }, include: { submittedBy: true } });
  if (!item) throw new AppError("NOT_FOUND", "That shot no longer exists.");
  if (item.status === input.status) return;
  await prisma.$transaction([
    prisma.galleryItem.update({ where: { id: item.id }, data: { status: input.status, rejectNote: input.status === "REJECTED" ? input.note || null : null } }),
    audit({ actor: user, action: `gallery.${input.status.toLowerCase()}`, entity: "GalleryItem", entityId: item.id, before: { status: item.status }, after: input, ip }),
  ]);
  revalidateTag("gallery");
  const p = item.submittedBy;
  if (p && item.status === "PENDING") {
    const m = galleryDecision({ appUrl: env.APP_URL, name: p.name ?? "there", title: item.title, approved: input.status === "APPROVED", note: input.note || null });
    await runEffects([{ name: "email.gallery", run: () => sendEmail({ to: p.emailUpdates ? p.email : null, ...m }) }, { name: "discord.dm", run: () => sendDm(p.discordId, { title: m.subject, description: input.note || undefined, url: `${env.APP_URL}/gallery` }) }]);
  }
});
