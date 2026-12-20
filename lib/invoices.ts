import "server-only";
import type { Invoice, User } from "@prisma/client";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { formatDate, formatZAR } from "./format";
import { prisma, type Tx } from "./prisma";
import { getSettings } from "./settings";
import type { Settings } from "./settings-schema";
import { getObject, putObject } from "./storage";
import { invoiceNumber, vatBreakdown } from "./subscriptions/logic";

/** Next number in a named sequence. The row lock makes it gapless and safe under concurrency. */
export async function nextNumber(key: "invoice" | "ticket", tx: Tx) {
  // One statement, so two first-ever invoices at the same moment cannot both try to create the row.
  await tx.$executeRaw`INSERT INTO Counter (\`key\`, \`value\`) VALUES (${key}, 1) ON DUPLICATE KEY UPDATE \`value\` = \`value\` + 1`;
  return (await tx.counter.findUniqueOrThrow({ where: { key } })).value;
}

export async function createInvoice(tx: Tx, input: { user: User; paymentId: string; subscriptionId: string; description: string; totalCents: number }, billing: Settings["billing"]) {
  const vat = vatBreakdown(input.totalCents, { enabled: billing.vatEnabled, rate: billing.vatRate });
  return tx.invoice.create({
    data: {
      number: invoiceNumber(await nextNumber("invoice", tx)),
      userId: input.user.id,
      paymentId: input.paymentId,
      subscriptionId: input.subscriptionId,
      description: input.description,
      totalCents: input.totalCents,
      ...vat,
      buyerName: input.user.name ?? input.user.discordTag ?? "ONYX RP player",
      buyerEmail: input.user.email,
    },
  });
}

/** The built-in PDF fonts cover Latin-1 only. Anything else (emoji in a Discord name) becomes "?". */
const latin = (s: string) => s.replace(/[\u202f\u00a0]/g, " ").replace(/[^\x20-\x7e\xa1-\xff]/g, "?");

export async function renderInvoicePdf(inv: Invoice, billing: Settings["billing"]): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${inv.number} ${billing.businessName}`);
  const page = doc.addPage([595.28, 841.89]);
  const regular = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.06, 0.13), soft = rgb(0.42, 0.39, 0.5), violet = rgb(0.43, 0.16, 0.85), voidC = rgb(0.02, 0.016, 0.035);
  const { width, height } = page.getSize();
  const text = (s: string, x: number, y: number, o: { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; right?: boolean } = {}) => {
    const size = o.size ?? 10, font = o.font ?? regular, t = latin(s);
    page.drawText(t, { x: o.right ? x - font.widthOfTextAtSize(t, size) : x, y, size, font, color: o.color ?? ink });
  };
  page.drawRectangle({ x: 0, y: height - 150, width, height: 150, color: voidC });
  page.drawRectangle({ x: 0, y: height - 153, width, height: 3, color: violet });
  try {
    const png = await doc.embedPng(await readFile(path.join(process.cwd(), "public/brand/logo.png")));
    page.drawImage(png, { x: 44, y: height - 132, width: 148, height: (148 * png.height) / png.width });
  } catch {
    text(billing.businessName, 48, height - 90, { size: 26, font: bold, color: rgb(1, 1, 1) });
  }
  const right = width - 48;
  text(billing.vatEnabled ? "TAX INVOICE" : "INVOICE", right, height - 74, { size: 22, font: bold, color: rgb(1, 1, 1), right: true });
  text(inv.number, right, height - 96, { size: 11, color: rgb(0.77, 0.71, 0.99), right: true });
  text(formatDate(inv.issuedAt), right, height - 113, { size: 10, color: rgb(0.77, 0.71, 0.99), right: true });

  let y = height - 200;
  text("From", 48, y, { color: soft });
  text("Billed to", 310, y, { color: soft });
  const from = [billing.businessName, ...billing.businessAddress.split(/\n|, /), billing.vatEnabled && billing.vatNumber ? `VAT no. ${billing.vatNumber}` : ""].filter(Boolean);
  const to = [inv.buyerName, inv.buyerEmail ?? ""].filter(Boolean);
  from.slice(0, 6).forEach((l, i) => text(l, 48, y - 18 - i * 15, { font: i ? regular : bold, size: i ? 10 : 12 }));
  to.forEach((l, i) => text(l, 310, y - 18 - i * 15, { font: i ? regular : bold, size: i ? 10 : 12 }));

  y -= 140;
  page.drawRectangle({ x: 40, y: y - 8, width: width - 80, height: 26, color: rgb(0.95, 0.93, 0.99) });
  text("Description", 48, y, { font: bold });
  text("Amount", right, y, { font: bold, right: true });
  y -= 34;
  text(inv.description, 48, y);
  text(formatZAR(inv.totalCents), right, y, { right: true });
  page.drawLine({ start: { x: 40, y: y - 16 }, end: { x: width - 40, y: y - 16 }, thickness: 0.7, color: rgb(0.85, 0.82, 0.92) });
  y -= 42;
  if (inv.vatCents > 0) {
    text("Subtotal (excl. VAT)", 360, y, { color: soft });
    text(formatZAR(inv.subtotalCents), right, y, { right: true });
    y -= 18;
    text(`VAT at ${inv.vatRate}%`, 360, y, { color: soft });
    text(formatZAR(inv.vatCents), right, y, { right: true });
    y -= 24;
  }
  text("Total paid (ZAR)", 360, y, { font: bold, size: 12 });
  text(formatZAR(inv.totalCents), right, y, { font: bold, size: 14, color: violet, right: true });
  text("Paid in full. Thank you for supporting the city.", 48, 72, { color: soft });
  text("Be Royal...", right, 72, { color: violet, font: bold, right: true });
  return Buffer.from(await doc.save());
}

/** Renders once and stores the file, so later settings changes never alter an issued invoice. */
export async function ensureInvoicePdf(inv: Invoice): Promise<Buffer> {
  const key = `invoices/${inv.number}.pdf`;
  if (inv.pdfUrl) {
    try {
      return await getObject(key);
    } catch {
      // The stored copy is gone. Fall through and render it again.
    }
  }
  const pdf = await renderInvoicePdf(inv, (await getSettings()).billing);
  const ref = await putObject(key, pdf, "application/pdf");
  await prisma.invoice.update({ where: { id: inv.id }, data: { pdfUrl: ref } });
  return pdf;
}
