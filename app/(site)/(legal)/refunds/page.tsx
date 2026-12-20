import Link from "next/link";
import { LegalPage } from "@/components/site/legal-page";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta({ title: "Refund policy", description: "When ONYX RP packages can be refunded and how to ask.", path: "/refunds" });

export default function RefundsPage() {
  return (
    <LegalPage
      title="Refund policy"
      intro="When you get your money back, and how to ask for it."
      updated="20 December 2026"
      sections={[
        ["In the first seven days", <p key="a">If you have not used any perks, you can have a full refund within seven days of your first payment. Using a perk means sending in a car request or having your walk-in MLO placed.</p>],
        ["After that", <p key="b">Perks start straight away, so we do not normally refund a month that has already begun. Cancel before your renewal date and you will not pay for the next one. You keep your perks until the month ends.</p>],
        ["When we always refund", <ul key="c"><li>You were charged twice for the same month.</li><li>You were charged after you cancelled.</li><li>We could not deliver what the package promised.</li></ul>],
        ["Changing tier", <p key="d">A new tier starts with a full payment and the old one stops the same day. Days left on the old tier are not refunded, so switch close to your renewal date.</p>],
        ["Bans", <p key="e">If you are banned for breaking the rules, the current month is not refunded and the subscription is cancelled so you are not charged again.</p>],
        ["How to ask", <p key="f">Open a <Link href="/support?category=Billing">billing ticket</Link> with your invoice number. We answer within three working days. Approved refunds go back to the card or account you paid with, and your bank may take up to ten working days to show it. Please ask us before you dispute a charge, because a dispute takes far longer.</p>],
      ]}
    />
  );
}
