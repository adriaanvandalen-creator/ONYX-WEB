import { route } from "@/lib/api";
import { submitCarRequest } from "@/lib/car-requests";
import { carRequestSchema } from "@/lib/validation/public";

export const POST = route({ auth: "user", schema: carRequestSchema, limit: { scope: "cars", max: 5, windowSeconds: 60 } }, async ({ input, user }) => {
  const r = await submitCarRequest(user, input);
  return { id: r.id, status: r.status };
});
