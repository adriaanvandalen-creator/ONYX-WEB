import { route } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { ensureInvoicePdf } from "@/lib/invoices";
import { isStaff } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/session";

export const runtime = "nodejs";

export const GET = route({ auth: "user", limit: { scope: "invoice", max: 30, windowSeconds: 60 } }, async ({ params, user }) => {
  const inv = await prisma.invoice.findUnique({ where: { number: params.number } });
  const allowed = inv && (inv.userId === user.id || (isStaff(user.role) && ((await hasPermission(user, "canViewRevenue")) || (await hasPermission(user, "canManageSubscriptions")))));
  if (!inv || !allowed) throw new AppError("NOT_FOUND", "Invoice not found.");
  const pdf = await ensureInvoicePdf(inv);
  return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${inv.number}.pdf"`, "Cache-Control": "private, no-store" } });
});
