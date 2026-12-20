import { route } from "@/lib/api";
import { submitApplication } from "@/lib/applications";
import { applicationSchema } from "@/lib/validation/public";

export const POST = route({ auth: "user", schema: applicationSchema, limit: { scope: "apply", max: 5, windowSeconds: 60 } }, async ({ input, user, ip }) => {
  const app = await submitApplication(user, input, ip);
  return { id: app.id, status: app.status };
});
