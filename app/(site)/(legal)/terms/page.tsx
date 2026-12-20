import Link from "next/link";
import { LegalPage } from "@/components/site/legal-page";
import { MIN_AGE } from "@/lib/age";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const generateMetadata = () => pageMeta({ title: "Terms of service", description: "The terms for using the ONYX RP website, server and store.", path: "/terms" });

export default async function TermsPage() {
  const { billing } = await getSettings();
  const us = billing.businessName;
  return (
    <LegalPage
      title="Terms of service"
      intro="The agreement between you and us when you use this website, play on the server or buy a package."
      updated="20 December 2026"
      sections={[
        ["Who we are", <p key="a">{us} (“we”, “us”) runs the ONYX RP website and the FiveM server it belongs to. {billing.businessAddress && `Our address is ${billing.businessAddress}. `}You can reach us through the <Link href="/support">support page</Link>.</p>],
        ["Who may use the site", <p key="b">ONYX RP is for adults. You must be {MIN_AGE} or older to apply for the whitelist, play on the server or buy a package. If we find out that somebody is younger, we close their access. One person may hold one account.</p>],
        ["Playing on the server", <p key="c">The <Link href="/rules">city rules</Link> are part of these terms. Staff may warn, kick or ban players who break them. You can appeal a ban through support. We try to keep the server online, but we may restart, change or pause it at any time for maintenance.</p>],
        ["Packages and billing", <><p key="d">A Royalty Package is a subscription. It gives you the perks listed on the <Link href="/packages">packages page</Link> for as long as it is active. Prices are in South African Rand{billing.vatEnabled ? " and include VAT" : ""}.</p><p>You pay when you subscribe, then automatically on each renewal date until you cancel. The price you signed up at stays the same until we ask you to move to a new one. If a renewal payment fails, your perks stay on for three days so you can fix it.</p></>],
        ["Cancelling", <p key="e">You can cancel at any time under My Account, Billing. You keep your perks until the end of the period you have paid for and you are not charged again. See the <Link href="/refunds">refund policy</Link> for when money goes back.</p>],
        ["What you are buying", <p key="f">Packages support the community and unlock perks inside our server. Cars, buildings and other items in the game are not property. They have no cash value, cannot be sold or transferred, and end with your subscription or if you are banned. Staff may decline a car request that does not suit the server, and you get that request back.</p>],
        ["Things you send us", <p key="g">You keep the rights to screenshots and text you submit. You allow us to show approved gallery shots on the website and our social pages. Do not send anything that belongs to someone else or breaks the law.</p>],
        ["Rockstar Games and Cfx.re", <p key="h">ONYX RP is a community project. It is not made, approved or endorsed by Rockstar Games, Take-Two Interactive or Cfx.re. Grand Theft Auto and GTA are trademarks of Take-Two Interactive. You need your own legal copy of GTA V to play.</p>],
        ["Our responsibility", <p key="i">We provide the website and server as they are. As far as the law allows, we are not responsible for losses caused by downtime, lost in-game progress or the behaviour of other players. Nothing here limits your rights under the Consumer Protection Act or the Electronic Communications and Transactions Act.</p>],
        ["Changes and law", <p key="j">We may update these terms. If a change affects your subscription, we will email you before it applies. South African law governs this agreement.</p>],
      ]}
    />
  );
}
