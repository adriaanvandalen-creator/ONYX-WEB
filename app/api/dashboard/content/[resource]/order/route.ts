import { route } from "@/lib/api";
import { orderContent } from "@/lib/dashboard/content";
import { orderSchema } from "@/lib/validation/dashboard";

export const PUT = route({ auth: "staff", schema: orderSchema }, async ({ params, input, user, ip }) => orderContent(params.resource, input.ids, user, ip));
