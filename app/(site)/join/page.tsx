import Image from "next/image";
import Link from "next/link";
import { PageHero, SectionHeading } from "@/components/brand/heading";
import { AgeNotice } from "@/components/site/age";
import { FaqList } from "@/components/site/faq-list";
import { JoinSteps, type JoinStep } from "@/components/site/join-steps";
import { JsonLd, faqLd } from "@/components/site/json-ld";
import { StatusPill } from "@/components/site/status-pill";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { getFaqs } from "@/lib/data/public";
import { MIN_AGE } from "@/lib/age";
import { botConfigured } from "@/lib/discord";
import { connectTarget } from "@/lib/fivem";
import { env } from "@/lib/env";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const generateMetadata = () => pageMeta({ title: "Join the city", description: `Six steps to your first day in ONYX RP, an ${MIN_AGE}+ server: install FiveM, join the Discord, read the rules, apply and connect.`, path: "/join" });

const SPECS: [string, string, string][] = [
  ["Processor", "Intel Core i5-3470 or AMD FX-8350", "Intel Core i5-9400 or AMD Ryzen 5 3600"],
  ["Memory", "8 GB", "16 GB"],
  ["Graphics", "NVIDIA GTX 660 or AMD HD 7870, 2 GB", "NVIDIA GTX 1660 or AMD RX 5600 XT, 6 GB"],
  ["Storage", "120 GB free", "150 GB free on an SSD"],
  ["Internet", "10 Mbps", "25 Mbps on a cable"],
  ["System", "Windows 10, 64-bit", "Windows 11, 64-bit"],
];

export default async function JoinPage() {
  const [settings, faqs] = await Promise.all([getSettings(), getFaqs("join")]);
  const target = connectTarget(settings.server.address || env.FIVEM_SERVER_ADDRESS || "", settings.server.cfxCode);
  const { discord } = settings;
  const steps: JoinStep[] = [
    { title: "Own GTA V", body: <p>Any PC copy works: Steam, Epic Games or the Rockstar launcher. Start the game once so it finishes setting itself up.</p> },
    { title: "Install FiveM", body: <><p>FiveM is the free program that connects GTA V to our city. It leaves your normal game alone.</p><p className="mt-4"><a href="https://fivem.net" target="_blank" rel="noreferrer" className="text-link">Download FiveM</a></p></> },
    { title: "Join our Discord", body: <><p>Announcements, support and your application result all arrive there.</p><p className="mt-4">{discord.inviteUrl ? <a href={discord.inviteUrl} target="_blank" rel="noreferrer" className="text-link">Open the Discord</a> : <span className="text-muted">{botConfigured() ? "You get your own invite when your application is approved." : "Ask staff for an invite."}</span>}</p></> },
    { title: "Read the rules", body: <><p>Ten minutes now saves you a ban later. The application asks about them.</p><p className="mt-4"><Link href="/rules" className="text-link">Read the rules</Link></p></> },
    { title: "Apply for the whitelist", body: <><p>You must be {MIN_AGE} or older. Tell us about yourself and your character. Your answers save as you type, so you can stop and come back.</p><p className="mt-5"><Button asChild><Link href="/apply">Start your application</Link></Button></p></> },
    { title: "Connect", body: (
      <>
        <p>Once you are approved, start FiveM and connect. The first join downloads our cars and buildings, so give it time.</p>
        {target.url ? (
          <div className="mt-5 grid gap-4 border bg-black p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <code className="text-lg text-text">{target.label}</code>
              <CopyButton value={target.label} label="Copy address" className="border border-chrome-1/25 px-3" />
            </div>
            <div className="flex flex-wrap items-center gap-5"><Button asChild variant="light"><a href={target.url}>Connect now</a></Button><StatusPill /></div>
          </div>
        ) : <p className="mt-4 text-muted">Staff share the server address on Discord.</p>}
      </>
    ) },
  ];
  return (
    <>
      <PageHero title="Join the city" intro="Six steps from here to your first shift. Most people are ready to apply in under an hour." image="/photos/truck-highway.webp" position="50% 60%"><AgeNotice className="mt-7" /></PageHero>
      <section aria-label="Steps to join" className="container grid gap-x-20 py-16 lg:grid-cols-[1.25fr_1fr] lg:py-20">
        <JoinSteps steps={steps} />
        <div className="hidden lg:block">
          <div className="sticky top-[calc(var(--header-h)+1.5rem)] aspect-[4/5] max-h-[calc(100svh-var(--header-h)-4rem)] w-full overflow-hidden bg-panel">
            <Image src="/photos/forecourt.webp" alt="An old sedan at a petrol station on a foggy night" fill sizes="40vw" className="object-cover" style={{ objectPosition: "62% 50%" }} />
          </div>
        </div>
      </section>
      <section className="border-t">
        <div className="container py-20">
          <SectionHeading title="Can my PC run it?" />
          <div className="relative mt-8 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead><tr className="text-muted"><th scope="col" className="py-3 pr-6 font-medium"><span className="sr-only">Part</span></th><th scope="col" className="py-3 pr-6 font-medium">Will run</th><th scope="col" className="py-3 font-medium">Runs well in a busy city</th></tr></thead>
              <tbody>{SPECS.map(([part, min, rec]) => <tr key={part} className="border-t"><th scope="row" className="py-3.5 pr-6 font-semibold text-text">{part}</th><td className="py-3.5 pr-6 text-text/80">{min}</td><td className="py-3.5 text-text">{rec}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      </section>
      {faqs.length > 0 && (
        <section className="container grid gap-x-16 gap-y-8 border-t pb-28 pt-20 lg:grid-cols-[1fr_1.7fr]">
          <div><SectionHeading size="md" title="Stuck?" /><p className="mt-4 text-text/80">These five fix most problems. If yours is not here, <Link href="/support" className="text-link">open a ticket</Link>.</p></div>
          <FaqList faqs={faqs} />
          <JsonLd data={faqLd(faqs)} />
        </section>
      )}
    </>
  );
}
