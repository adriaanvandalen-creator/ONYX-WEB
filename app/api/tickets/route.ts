import { route } from "@/lib/api";
import { createTicket, ticketUrl } from "@/lib/tickets";
import { ticketSchema } from "@/lib/validation/public";

export const POST = route({ auth: "optional", schema: ticketSchema, limit: { scope: "ticket", max: 5, windowSeconds: 60 } }, async ({ input, user, ip }) => {
  const t = await createTicket(user, input, ip);
  return { number: t.number, path: ticketUrl(t).replace(/^https?:\/\/[^/]+/, "") };
});
