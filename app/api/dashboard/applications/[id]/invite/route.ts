import { route } from "@/lib/api";
import { resendInvite } from "@/lib/applications";

export const POST = route({ auth: "staff", permission: "canReviewApplications", limit: { scope: "invite", max: 20, windowSeconds: 60 } }, async ({ params, user, ip }) => ({ report: await resendInvite(params.id, user, ip) }));
