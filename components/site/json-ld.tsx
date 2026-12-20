import { env } from "@/lib/env";
import type { PublicPackage } from "@/lib/data/public";
import type { Settings } from "@/lib/settings-schema";

/** Escapes < so content can never close the script tag. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
}

export const organizationLd = (s: Settings) => ({
  "@type": "Organization",
  "@id": `${env.APP_URL}/#org`,
  name: s.general.serverName,
  url: env.APP_URL,
  logo: `${env.APP_URL}/brand/logo.png`,
  areaServed: "ZA",
  founder: ["Frikkie Botha", "Minkie Botha", "Calvin Botha", "Ruan Botha"].map((name) => ({ "@type": "Person", name })),
  sameAs: [s.discord.inviteUrl, ...Object.values(s.socials)].filter(Boolean),
});

export const productLd = (p: PublicPackage) => ({
  "@type": "Product",
  name: `ONYX RP ${p.name}`,
  description: p.description || p.entitlementText,
  image: new URL(p.image ?? "/brand/logo.png", env.APP_URL).toString(),
  brand: { "@id": `${env.APP_URL}/#org` },
  offers: {
    "@type": "Offer",
    price: (p.priceCents / 100).toFixed(2),
    priceCurrency: "ZAR",
    availability: `https://schema.org/${p.soldOut ? "SoldOut" : "InStock"}`,
    url: `${env.APP_URL}/checkout/${p.slug}`,
    priceSpecification: { "@type": "UnitPriceSpecification", price: (p.priceCents / 100).toFixed(2), priceCurrency: "ZAR", billingDuration: { MONTHLY: "P1M", QUARTERLY: "P3M", YEARLY: "P1Y" }[p.interval] },
  },
});

export const faqLd = (faqs: { question: string; answer: string }[]) => ({ "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) });
