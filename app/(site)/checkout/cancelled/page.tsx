import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/brand/heading";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Payment not completed", robots: { index: false } };

export default async function CancelledPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref = "" } = await searchParams;
  const user = await requireUser(`/checkout/cancelled?ref=${encodeURIComponent(ref)}`);
  const order = await prisma.order.findFirst({ where: { reference: ref, userId: user.id }, include: { package: { select: { slug: true, name: true } } } });
  const failed = order?.status === "FAILED";
  return (
    <div className="container grid min-h-[78svh] content-center pt-[var(--header-h)]">
      <SectionHeading as="h1" auto size="xl" title={failed ? "The payment failed" : "Payment cancelled"} intro={failed ? "Your bank said no and you were not charged. Check your card details and limits, then try again." : "You were not charged. Nothing changed on your account."} />
      <div className="mt-9 flex flex-wrap gap-3">
        <Button asChild size="lg"><Link href={order ? `/checkout/${order.package.slug}` : "/packages"}>Try again</Link></Button>
        <Button asChild size="lg" variant="outline"><Link href="/support?category=Billing">Get help</Link></Button>
      </div>
    </div>
  );
}
