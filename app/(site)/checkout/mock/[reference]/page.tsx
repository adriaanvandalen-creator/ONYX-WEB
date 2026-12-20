import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { MockPay } from "@/components/site/mock-pay";
import { Notice } from "@/components/ui/misc";
import { formatZAR } from "@/lib/format";
import { mockAllowed } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Test payment", robots: { index: false } };

export default async function MockPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const user = await requireUser(`/checkout/mock/${reference}`);
  const order = await prisma.order.findUnique({ where: { reference }, include: { package: true } });
  if (!mockAllowed() || !order || order.userId !== user.id || order.provider !== "mock") notFound();
  if (order.status === "PAID") redirect(`/checkout/success?ref=${reference}`);
  return (
    <div className="container max-w-xl pb-28 pt-[calc(var(--header-h)+4rem)]">
      <Notice tone="gold">This is a test payment page. No money moves and no card is needed.</Notice>
      <h1 className="mt-8 text-[clamp(2rem,4vw,2.8rem)] font-bold leading-tight">Pay {formatZAR(order.amountCents)} for {order.package.name}</h1>
      <p className="mb-8 mt-3 break-all text-muted">Order {order.reference}</p>
      <MockPay reference={reference} />
    </div>
  );
}
