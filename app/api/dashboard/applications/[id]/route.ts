import { route } from "@/lib/api";
import { reviewApplication } from "@/lib/applications";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { reviewSchema } from "@/lib/validation/dashboard";

export const POST = route({ auth: "staff", permission: "canReviewApplications", schema: reviewSchema }, async ({ params, input, user, ip }) => {
  const { status, note, score, staffNotes } = input;
  if (staffNotes !== undefined || (score !== undefined && !status)) {
    await prisma.whitelistApplication.update({ where: { id: params.id }, data: { ...(staffNotes !== undefined ? { staffNotes: staffNotes || null } : {}), ...(score !== undefined ? { score } : {}) } });
    await audit({ actor: user, action: "application.notes", entity: "WhitelistApplication", entityId: params.id, after: { score, staffNotes }, ip });
  }
  if (status) return { report: (await reviewApplication(params.id, status, { note, score, actor: user, ip })).report };
});
