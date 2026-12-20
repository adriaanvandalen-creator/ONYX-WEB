import "server-only";
import type { Ticket, TicketStatus, User } from "@prisma/client";
import { randomBytes } from "node:crypto";
import type { z } from "zod";
import { ticketUpdate } from "@/emails/templates";
import { audit } from "./audit";
import { postEmbed, sendDm } from "./discord";
import { runEffects } from "./effects";
import { sendEmail } from "./email";
import { env } from "./env";
import { AppError } from "./errors";
import { nextNumber } from "./invoices";
import { prisma } from "./prisma";
import { assertOwnUploads } from "./storage";
import type { ticketSchema } from "./validation/public";

/** Guests get a link with a secret token. Players open theirs while signed in. */
export const ticketUrl = (t: Pick<Ticket, "id" | "accessToken" | "userId">) => `${env.APP_URL}/support/${t.id}${t.userId ? "" : `?t=${t.accessToken}`}`;

export async function createTicket(user: User | null, input: z.infer<typeof ticketSchema>, ip?: string) {
  const email = user?.email ?? (input.email || null), name = user?.name ?? user?.discordTag ?? (input.name || null);
  if (!user && (!email || !name)) throw new AppError("VALIDATION", "Check the highlighted fields.", { ...(email ? {} : { email: "We need an email address to reply to you" }), ...(name ? {} : { name: "Tell us your name" }) });
  if (input.attachment) {
    if (!user) throw new AppError("VALIDATION", "Sign in to attach a screenshot.", { attachment: "Sign in to attach a screenshot" });
    await assertOwnUploads([input.attachment], user.id);
  }
  const ticket = await prisma.$transaction(async (tx) => tx.ticket.create({
    data: {
      number: await nextNumber("ticket", tx), accessToken: randomBytes(24).toString("base64url"), userId: user?.id, guestName: user ? null : name, guestEmail: user ? null : email, category: input.category, subject: input.subject,
      messages: { create: { authorId: user?.id, authorName: name!, body: input.description, attachmentUrl: input.attachment || null } },
    },
  }));
  await audit({ actor: user, action: "ticket.opened", entity: "Ticket", entityId: ticket.id, after: { number: ticket.number, category: ticket.category }, ip });
  await runEffects([
    { name: "email.ticket", run: () => sendEmail({ to: email, ...ticketUpdate({ appUrl: env.APP_URL, name: name!, number: ticket.number, subjectLine: ticket.subject, message: input.description, url: ticketUrl(ticket), kind: "received" }) }) },
    { name: "discord.ticket", run: () => postEmbed("staff", { title: `Ticket #${ticket.number}: ${ticket.subject}`, description: input.description.slice(0, 600), url: `${env.APP_URL}/dashboard/tickets/${ticket.id}`, fields: [{ name: "From", value: user?.discordTag ?? name! }, { name: "Category", value: ticket.category }] }) },
  ]);
  return ticket;
}

/** Adds a message. Staff replies reach the player by email and DM; internal notes reach nobody. */
export async function replyToTicket(ticketId: string, input: { body: string; attachment?: string; internal?: boolean; status?: TicketStatus }, by: { user: User | null; staff: boolean }, ip?: string) {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId }, include: { user: true } });
  if (!ticket) throw new AppError("NOT_FOUND", "Ticket not found.");
  if (ticket.status === "CLOSED" && !by.staff) throw new AppError("CONFLICT", "This ticket is closed. Open a new one and mention this number.");
  if (input.attachment) {
    if (!by.user) throw new AppError("VALIDATION", "Sign in to attach a screenshot.", { attachment: "Sign in to attach a screenshot" });
    await assertOwnUploads([input.attachment], by.user.id);
  }
  const authorName = by.user?.name ?? by.user?.discordTag ?? ticket.guestName ?? "Guest";
  // A staff answer waits for the player. A player answer puts the ticket back in the queue.
  const status = input.internal ? ticket.status : (input.status ?? (by.staff ? "PENDING" : "OPEN"));
  await prisma.$transaction([
    prisma.ticketMessage.create({ data: { ticketId, authorId: by.user?.id, authorName, fromStaff: by.staff, internal: Boolean(input.internal), body: input.body, attachmentUrl: input.attachment || null } }),
    prisma.ticket.update({ where: { id: ticketId }, data: { status, ...(input.internal ? {} : { lastReplyAt: new Date() }) } }),
  ]);
  if (by.staff) await audit({ actor: by.user, action: input.internal ? "ticket.note" : "ticket.reply", entity: "Ticket", entityId: ticketId, after: { status }, ip });
  if (input.internal) return;
  const url = ticketUrl(ticket), to = ticket.user?.email ?? ticket.guestEmail, name = ticket.user?.name ?? ticket.guestName ?? "there";
  await runEffects(by.staff
    ? [
        { name: "email.ticket", run: () => sendEmail({ to: ticket.user && !ticket.user.emailUpdates ? null : to, ...ticketUpdate({ appUrl: env.APP_URL, name, number: ticket.number, subjectLine: ticket.subject, message: input.body, url, kind: "reply" }) }) },
        { name: "discord.dm", run: () => sendDm(ticket.user?.discordId, { title: `Reply on ticket #${ticket.number}`, description: input.body.slice(0, 600), url }) },
      ]
    : [{ name: "discord.ticket", run: () => postEmbed("staff", { title: `Player replied on ticket #${ticket.number}`, description: input.body.slice(0, 600), url: `${env.APP_URL}/dashboard/tickets/${ticket.id}` }) }]);
}

/** The ticket, if this visitor may read it: its owner, or anyone holding the guest link. */
export async function readableTicket(id: string, user: User | null, token?: string) {
  const ticket = await prisma.ticket.findUnique({ where: { id }, include: { messages: { where: { internal: false }, orderBy: { createdAt: "asc" } } } });
  if (!ticket) return null;
  const owner = Boolean(user && ticket.userId === user.id), guest = Boolean(!ticket.userId && token && token === ticket.accessToken);
  return owner || guest ? ticket : null;
}
