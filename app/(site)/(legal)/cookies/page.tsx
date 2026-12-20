import type { ReactNode } from "react";
import { CookieSettingsLink } from "@/components/site/cookie-consent";
import { LegalPage } from "@/components/site/legal-page";
import { pageMeta } from "@/lib/seo";

export const generateMetadata = () => pageMeta({ title: "Cookie policy", description: "The cookies and browser storage ONYX RP uses.", path: "/cookies" });

const ROWS = [
  ["onyx.session", "Keeps you signed in", "30 days", "Essential"],
  ["authjs.csrf-token, authjs.callback-url and other authjs cookies", "Protect the sign-in form and return you to the right page", "Until you close the browser", "Essential"],
  ["onyx.consent", "Remembers your cookie choice", "180 days", "Essential"],
  ["onyx.motion (browser storage)", "Remembers if you turned animations on or off", "Until you clear it", "Essential"],
  ["onyx.apply (browser storage)", "Keeps your unfinished whitelist application on this device", "Until you send it or clear it", "Essential"],
];

export default function CookiesPage() {
  const counting = Boolean(process.env.ANALYTICS_SRC);
  return (
    <LegalPage
      title="Cookie policy"
      intro="We use very few cookies. Here is every one of them."
      updated="20 December 2026"
      sections={([
        ["What we use", <div key="a" className="relative overflow-x-auto"><table className="min-w-[560px]"><thead><tr><th>Name</th><th>What it does</th><th>Lasts</th><th>Type</th></tr></thead><tbody>{ROWS.filter(([name]) => counting || name !== "onyx.consent").map((r) => <tr key={r[0]}>{r.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody></table></div>],
        ["Visit counting", <p key="b">{counting ? "Visit counting only loads after you choose “Accept all”. It counts pages and devices without building a profile of you." : "We do not count visits. If that changes, we will ask you first."}</p>],
        ["Payment pages", <p key="c">When you pay, you leave for the payment gateway, which sets its own cookies under its own policy.</p>],
        counting && ["Change your mind", <p key="d">You can make a new choice at any time: <span className="underline"><CookieSettingsLink /></span>.</p>],
      ] as ([string, ReactNode] | false)[]).filter((s) => s !== false)}
    />
  );
}
