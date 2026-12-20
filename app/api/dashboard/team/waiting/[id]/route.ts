import { route } from "@/lib/api";
import { removeInvite } from "@/lib/team";

export const DELETE = route({ auth: "staff" }, async ({ params, user, ip }) => removeInvite(user, params.id, ip));
