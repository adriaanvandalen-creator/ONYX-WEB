import { route } from "@/lib/api";
import { reviewApplication } from "@/lib/applications";
import { AppError } from "@/lib/errors";
import { bulkReviewSchema } from "@/lib/validation/dashboard";

export const POST = route({ auth: "staff", permission: "canReviewApplications", schema: bulkReviewSchema }, async ({ input, user, ip }) => {
  let done = 0, skipped = 0;
  for (const id of input.ids) {
    try { await reviewApplication(id, input.status, { note: input.note || undefined, actor: user, ip }); done++; } catch (e) { if (!(e instanceof AppError)) throw e; skipped++; }
  }
  return { done, skipped };
});
