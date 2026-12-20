import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/site/checkout-form";
import { Icon } from "@/components/site/icons";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { getPackages } from "@/lib/data/public";
import { INTERVAL_LABEL, formatDate } from "@/lib/format";
import { activeProvider } from "@/lib/payments";
import { requireUser } from "@/lib/session";
import { currentSubscription } from "@/lib/subscriptions/service";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

const GATEWAY = { payfast: "PayFast's secure page", paystack: "Paystack's secure page", mock: "a test payment page. No real money moves" };

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pkg = (await getPackages()).find((p) => p.slug === slug);
  if (!pkg) notFound();
  const user = await requireUser(`/checkout/${slug}`);
  const [current, provider] = await Promise.all([currentSubscription(user.id), activeProvider().catch(() => null)]);
  const same = current?.packageId === pkg.id && !current.cancelAtPeriodEnd;
  const blocked = user.bannedFromStore ? ["Your store access is blocked", <>Think this is a mistake? <Link href="/support?category=Billing" className="underline">Open a ticket</Link>.</>]
    : !user.discordId ? ["Sign in with Discord first", "Subscriptions need a Discord account, because your role and messages go there."]
    : pkg.soldOut ? [`${pkg.name} is sold out`, <>Have a look at the <Link href="/packages" className="underline">other packages</Link>.</>]
    : same ? [`You already have ${pkg.name}`, `It renews on ${formatDate(current.currentPeriodEnd)}.`]
    : !provider ? ["Payments are not open yet", "The owners still need to connect the payment gateway. Check back soon."]
    : null;
  return (
    <div className="container pb-28 pt-[calc(var(--header-h)+2.5rem)]">
      <Link href="/packages" className="text-link">All packages</Link>
      <div className="mt-6 grid gap-x-16 gap-y-10 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <div className="relative aspect-[16/9] overflow-hidden bg-panel">{pkg.image && <Image src={pkg.image} alt="" fill priority sizes="(max-width: 1024px) 100vw, 680px" className="object-cover" />}</div>
          <h1 className="display mt-7 text-[clamp(2.8rem,6vw,4.6rem)] text-chrome-1">{pkg.name}</h1>
          <p className="mt-2 text-[1.2rem] text-text">{pkg.entitlementText}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">{pkg.perks.map((k) => <li key={k.label} className="flex gap-3 text-text/90"><Icon name={k.icon} className="mt-0.5 h-5 w-5 shrink-0 text-muted" />{k.label}</li>)}</ul>
        </div>
        <div className="lg:sticky lg:top-32 lg:self-start">
          <div className="border bg-black p-6 sm:p-8">
            {blocked ? (
              <><p className="text-xl font-semibold">{blocked[0]}</p><p className="mt-2 leading-relaxed text-text/85">{blocked[1]}</p><Button asChild variant="outline" className="mt-6"><Link href={same ? "/account" : "/packages"}>{same ? "Open my account" : "Back to packages"}</Link></Button></>
            ) : (
              <>
                {current && !same && <Notice tone="gold" className="mb-6" title={`This replaces your ${current.package.name}`}>{current.package.name} stops as soon as you pay. Days left on it are not refunded.</Notice>}
                <CheckoutForm packageId={pkg.id} priceCents={pkg.priceCents} per={INTERVAL_LABEL[pkg.interval]} gateway={GATEWAY[provider!.name]} />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
