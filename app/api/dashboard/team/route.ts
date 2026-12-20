import { route } from "@/lib/api";
import { addStaff } from "@/lib/team";
import { addStaffSchema } from "@/lib/validation/dashboard";

/** Owners only. The check is inside lib/team.ts, next to the changes it protects. */
export const POST = route({ auth: "staff", schema: addStaffSchema, limit: { scope: "team", max: 30, windowSeconds: 60 } }, async ({ input, user, ip }) => ({ state: await addStaff(user, input, ip) }));
