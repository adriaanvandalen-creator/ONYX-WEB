import { route } from "@/lib/api";
import { setAccess } from "@/lib/team";
import { accessSchema } from "@/lib/validation/dashboard";

export const PUT = route({ auth: "staff", schema: accessSchema }, async ({ params, input, user, ip }) => setAccess(user, params.id, input, ip));
export const DELETE = route({ auth: "staff" }, async ({ params, user, ip }) => setAccess(user, params.id, null, ip));
