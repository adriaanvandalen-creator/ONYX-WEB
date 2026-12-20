import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { WaitForPayment } from "@/components/site/payment-result";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { mediaUrl } from "@/lib/storage";
import { FULL_SCREEN } from "@/lib/photo-sizes";

export const metadata: Metadata = { title: "Your payment", robots: { index: false } };

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref = "" } = await searchParams;
  const user = await requireUser(`/checkout/success?ref=${encodeURIComponent(ref)}`);
  const order = await prisma.order.findUnique({ where: { reference: ref }, include: { package: true, subscription: true } });
  if (!order || order.userId !== user.id) notFound();
  if (order.status === "FAILED" || order.status === "CANCELLED") redirect(`/checkout/cancelled?ref=${ref}`);
  const paid = order.status === "PAID" || order.status === "REFUNDED";
  const linked = Boolean(user.licenseId || user.steamHex || user.fivemIdentifier);
  return (
    <section className="relative flex min-h-svh items-end overflow-hidden">
      {order.package.imageUrl && <Image src={mediaUrl(order.package.imageUrl)} alt="" fill priority sizes={FULL_SCREEN} className={paid ? "shot-in object-cover" : "object-cover opacity-40"} />}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(rgb(var(--onyx-void-rgb)/0.45),transparent_30%,rgb(var(--onyx-void-rgb)/0.55)_60%,rgb(var(--onyx-void-rgb)/0.95))]" />
      <div className="container relative pb-16 pt-40">
        {paid ? (
          <div data-in="">
            <svg viewBox="0 0 64 64" className="h-16 w-16 text-chrome-1" fill="none" stroke="currentColor" strokeWidth="5" aria-hidden><path d="M10 34 26 50 54 16" pathLength={1} className="tick-draw" /></svg>
            <h1 className="rise display mt-5 text-[clamp(3rem,9vw,7rem)] text-chrome-1 [--delay:120ms]">You are {order.package.name}</h1>
            <p className="rise mt-5 max-w-[58ch] text-[1.15rem] leading-relaxed [--delay:220ms]">Your payment went through and your perks are on. {order.subscription && `Your next payment is on ${formatDate(order.subscription.currentPeriodEnd)}. `}The invoice is on its way to {user.email ?? "your account"}.</p>
            <div className="rise mt-8 flex flex-wrap gap-3 [--delay:320ms]">
              {linked ? order.package.carsPerMonth > 0 && <Button asChild size="lg"><Link href="/account?tab=cars">Request your first car</Link></Button> : <Button asChild size="lg"><Link href="/account?tab=connections">Link your FiveM account</Link></Button>}
              <Button asChild size="lg" variant="light"><Link href="/account">Open my account</Link></Button>
            </div>
          </div>
        ) : <><h1 className="display mb-8 text-[clamp(2.6rem,7vw,5.5rem)] text-chrome-1">Checking your payment</h1><WaitForPayment reference={ref} /></>}
      </div>
    </section>
  );
}
