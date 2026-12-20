import Link from "next/link";
import { LegalPage } from "@/components/site/legal-page";
import { MIN_AGE } from "@/lib/age";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const generateMetadata = () => pageMeta({ title: "Privacy policy", description: "What personal information ONYX RP keeps, why, for how long, and your rights under POPIA.", path: "/privacy" });

export default async function PrivacyPage() {
  const { billing, legal, email } = await getSettings();
  const officerEmail = legal.informationOfficerEmail || email.supportAddress;
  return (
    <LegalPage
      title="Privacy policy"
      intro="What we keep about you, why we need it, and how to see it or have it deleted. It follows the Protection of Personal Information Act (POPIA)."
      updated="20 December 2026"
      sections={[
        ["Who is responsible", <p key="a">{billing.businessName} is the responsible party. {legal.informationOfficer ? `Our information officer is ${legal.informationOfficer}. ` : "The owners act as information officer. "}{officerEmail ? <>Write to <a href={`mailto:${officerEmail}`}>{officerEmail}</a>.</> : <>Write to us through the <Link href="/support?category=Account%20and%20privacy">support page</Link>.</>}</p>],
        ["What we collect", (
          <ul key="b">
            <li><strong>From Discord when you sign in:</strong> your Discord ID, username, avatar and verified email address.</li>
            <li><strong>From you:</strong> whitelist answers, car requests, support tickets, screenshots and your email choices.</li>
            <li><strong>From the game server when you link your account:</strong> your FiveM, Steam and Rockstar licence identifiers.</li>
            <li><strong>From payments:</strong> amounts, dates, references and invoices. The payment gateway handles your card, and we never see the number.</li>
            <li><strong>For security:</strong> IP addresses in our logs when you sign in, submit a form or change your account.</li>
          </ul>
        )],
        ["Why we may use it", (
          <ul key="c">
            <li><strong>To keep our agreement with you:</strong> running your account, subscription, perks, whitelist and tickets.</li>
            <li><strong>Because the law requires it:</strong> keeping invoices and payment records.</li>
            <li><strong>For our legitimate interest:</strong> keeping the site secure and stopping fraud and cheating.</li>
            <li><strong>With your permission:</strong> news emails and visit counting. You can change your mind at any time.</li>
          </ul>
        )],
        ["Who we share it with", <><p key="d">Discord receives role changes and messages. The payment gateway (PayFast or Paystack) receives your name, email address and order. Our hosting, storage and email providers process data for us. Some of them store it outside South Africa, under agreements that protect it to a similar standard.</p><p>We do not sell personal information and we do not use advertising trackers.</p></>],
        ["How long we keep it", (
          <ul key="e">
            <li>Account and game identifiers: until you delete your account.</li>
            <li>Whitelist applications and tickets: until you delete your account.</li>
            <li>Invoices and payments: five years, as tax law requires.</li>
            <li>Security and audit logs: as long as we need them to protect the community.</li>
          </ul>
        )],
        ["Your rights", <><p key="f">You can see, correct and delete your information, object to how we use it, and withdraw permission you gave. Sign in and open <Link href="/account?tab=settings">account settings</Link> to download everything we hold about you or to ask for deletion. We act on requests within 30 days.</p><p>If you are unhappy with our answer, you can complain to the Information Regulator of South Africa at <a href="https://inforegulator.org.za" target="_blank" rel="noreferrer">inforegulator.org.za</a>.</p></>],
        ["Younger players", <p key="g">ONYX RP is for people of {MIN_AGE} and older, and we do not want to hold information about anybody younger. If you think we do, tell us through the <Link href="/support">support page</Link> and we will delete it.</p>],
        ["Keeping it safe", <p key="h">Traffic is encrypted, uploads sit behind links that expire, and staff only see what their role needs. Every staff change is logged. If a breach ever affects you, we will tell you and the Information Regulator.</p>],
      ]}
    />
  );
}
