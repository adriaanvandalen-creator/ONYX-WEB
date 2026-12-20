import { route } from "@/lib/api";
import { createContent } from "@/lib/dashboard/content";
import { z } from "zod";

export const POST = route({ auth: "staff", schema: z.record(z.string(), z.unknown()) }, async ({ params, input, user, ip }) => createContent(params.resource, input, user, ip));
