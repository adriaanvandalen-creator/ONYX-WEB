import { route } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { readableTicket, replyToTicket } from "@/lib/tickets";
import { ticketReplySchema } from "@/lib/validation/public";

export const POST = route({ auth: "optional", schema: ticketReplySchema, limit: { scope: "ticket-reply", max: 10, windowSeconds: 60 } }, async ({ input, user, params, ip }) => {
  const ticket = await readableTicket(params.id, user, input.token);
  if (!ticket) throw new AppError("NOT_FOUND", "Ticket not found.");
  await replyToTicket(ticket.id, { body: input.body, attachment: input.attachment }, { user: ticket.userId ? user : null, staff: false }, ip);
  return { ok: true };
});
