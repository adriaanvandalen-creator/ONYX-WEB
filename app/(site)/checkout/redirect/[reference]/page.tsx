import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AutoPost } from "@/components/site/auto-post";
import { PayFastProvider, providerByName } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { checkoutInput } from "@/lib/subscriptions/service";

export const metadata: Metadata = { title: "Taking you to PayFast", robots: { index: false }, referrer: "origin" };

export default async function RedirectPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const user = await requireUser(`/checkout/redirect/${reference}`);
  const order = await prisma.order.findUnique({ where: { reference }, include: { package: true, user: true } });
  if (!order || order.userId !== user.id || order.provider !== "payfast") notFound();
  if (order.status !== "PENDING") redirect(`/checkout/success?ref=${reference}`);
  const { action, fields } = (providerByName("payfast") as PayFastProvider).checkoutForm(checkoutInput(order));
  return (
    <div className="container grid min-h-[70svh] content-center justify-items-start gap-6 pt-[var(--header-h)]">
      <h1 className="text-[clamp(2rem,4vw,3rem)] font-bold leading-tight">Taking you to PayFast</h1>
      <p className="max-w-[52ch] text-text/85">Your payment happens on PayFast. Press the button if nothing happens after a few seconds.</p>
      <AutoPost action={action} fields={fields} />
    </div>
  );
}
