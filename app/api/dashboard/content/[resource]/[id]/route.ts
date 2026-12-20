import { z } from "zod";
import { route } from "@/lib/api";
import { deleteContent, updateContent } from "@/lib/dashboard/content";

export const PATCH = route({ auth: "staff", schema: z.record(z.string(), z.unknown()) }, async ({ params, input, user, ip }) => updateContent(params.resource, params.id, input, user, ip));
export const DELETE = route({ auth: "staff" }, async ({ params, user, ip }) => deleteContent(params.resource, params.id, user, ip));
