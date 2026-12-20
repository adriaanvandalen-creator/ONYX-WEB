import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/session";
import { replyToTicket } from "@/lib/tickets";
import { ticketStaffReplySchema, ticketUpdateSchema } from "@/lib/validation/dashboard";

export const POST = route({ auth: "staff", permission: "canHandleTickets", schema: ticketStaffReplySchema }, async ({ params, input, user, ip }) => {
  await replyToTicket(params.id, input, { user, staff: true }, ip);
});
export const PATCH = route({ auth: "staff", permission: "canHandleTickets", schema: ticketUpdateSchema }, async ({ params, input, user, ip }) => {
  const before = await prisma.ticket.findUnique({ where: { id: params.id }, select: { status: true, assigneeId: true } });
  if (!before) throw new AppError("NOT_FOUND", "Ticket not found.");
  if (input.assigneeId) {
    const who = await prisma.user.findUnique({ where: { id: input.assigneeId }, select: { role: true, customAccess: true, accessKeys: true } });
    if (!who || !(await hasPermission(who, "canHandleTickets"))) throw new AppError("VALIDATION", "Pick someone who may open tickets.");
  }
  const data = { ...(input.status ? { status: input.status } : {}), ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId || null } : {}) };
  await prisma.ticket.update({ where: { id: params.id }, data });
  await audit({ actor: user, action: "ticket.updated", entity: "Ticket", entityId: params.id, before, after: data, ip });
});
