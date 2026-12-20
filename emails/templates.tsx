import { Cta, Layout, P, Quote, Rows } from "./layout";

/** Every transactional email. Each returns a subject and a React body. */
type Base = { appUrl: string; name: string };

export const subscriptionReceipt = (d: Base & { tier: string; amount: string; invoice: string; renews: string; renewal: boolean; perks: string[] }) => ({
  subject: d.renewal ? `Your ${d.tier} receipt, ${d.invoice}` : `Welcome to ${d.tier}. Be royal.`,
  body: (
    <Layout appUrl={d.appUrl} preview={`${d.amount} received. Invoice ${d.invoice} is attached.`} title={d.renewal ? `${d.tier} renewed` : `You are ${d.tier} now, ${d.name}`}>
      <P>{d.renewal ? "Thanks for keeping the city running. Your perks carry on and your car requests have been topped up." : "Your payment went through and your perks are switched on. Your Discord role can take a minute to show."}</P>
      <Rows rows={[["Package", d.tier], ["Paid", d.amount], ["Invoice", d.invoice], ["Next payment", d.renews]]} />
      {!d.renewal && d.perks.length > 0 && <P>Included: {d.perks.join(", ")}.</P>}
      <Cta href={`${d.appUrl}/account`}>Open my account</Cta>
      <P>Your invoice is attached as a PDF.</P>
    </Layout>
  ),
});

export const paymentFailed = (d: Base & { tier: string; amount: string; until: string }) => ({
  subject: `Your ${d.tier} payment did not go through`,
  body: (
    <Layout appUrl={d.appUrl} preview={`We could not collect ${d.amount}.`} title="That payment did not go through">
      <P>Hi {d.name}, the payment of {d.amount} for {d.tier} was declined. Your bank may have blocked it, or the card has expired.</P>
      <P>Your perks stay on until {d.until}. If it fails again they switch off and you can subscribe again at any time.</P>
      <Cta href={`${d.appUrl}/account?tab=billing`}>Check my billing</Cta>
    </Layout>
  ),
});

export const subscriptionCancelled = (d: Base & { tier: string; until: string | null }) => ({
  subject: d.until ? `Your ${d.tier} subscription is cancelled` : `Your ${d.tier} perks have ended`,
  body: (
    <Layout appUrl={d.appUrl} preview={d.until ? `Perks stay on until ${d.until}.` : "Your subscription has ended."} title={d.until ? "Subscription cancelled" : `${d.tier} has ended`}>
      <P>{d.until ? `Hi ${d.name}, you will not be charged again. You keep every ${d.tier} perk until ${d.until}.` : `Hi ${d.name}, your ${d.tier} subscription has ended, so the Discord role and in-city perks are off.`}</P>
      <P>Thank you for backing the city. You are welcome back whenever you like.</P>
      <Cta href={`${d.appUrl}/packages`}>See packages</Cta>
    </Layout>
  ),
});

export const refundIssued = (d: Base & { amount: string; reason: string }) => ({
  subject: `Refund of ${d.amount} on the way`,
  body: (
    <Layout appUrl={d.appUrl} preview={`We refunded ${d.amount}.`} title="Your refund is on the way">
      <P>Hi {d.name}, we sent {d.amount} back to the card or account you paid with. Banks usually take 3 to 10 working days to show it.</P>
      <Quote>{d.reason}</Quote>
    </Layout>
  ),
});

export const carRequestUpdate = (d: Base & { car: string; status: "PENDING" | "APPROVED" | "INSTALLED" | "REJECTED"; note: string | null }) => {
  const copy = {
    PENDING: ["Car request received", `We have your request for the ${d.car}. Staff will look at it soon.`],
    APPROVED: ["Car request approved", `The ${d.car} is approved and in the workshop queue.`],
    INSTALLED: ["Your car is in the city", `The ${d.car} is installed. Open a ticket if it is not in your garage.`],
    REJECTED: ["Car request declined", `We cannot add the ${d.car}. Your request has been given back, so you can pick another car.`],
  }[d.status];
  return {
    subject: `${copy[0]}: ${d.car}`,
    body: (
      <Layout appUrl={d.appUrl} preview={copy[1]} title={copy[0]}>
        <P>Hi {d.name}. {copy[1]}</P>
        {d.note && <Quote>{d.note}</Quote>}
        <Cta href={`${d.appUrl}/account?tab=cars`}>View my requests</Cta>
      </Layout>
    ),
  };
};

export const applicationUpdate = (d: Base & { status: "PENDING" | "CHANGES_REQUESTED" | "APPROVED" | "DENIED"; note: string | null; invite?: { url: string; personal: boolean } | null }) => {
  const copy = {
    PENDING: ["We have your application", "Your whitelist application is in the queue. A staff member reads every one. You will hear from us by email."],
    CHANGES_REQUESTED: ["Your application needs a few changes", "You are close. Have a look at the note below, update your answers and send it in again."],
    APPROVED: ["You are in. Welcome to the city", "Your whitelist application was approved. Connect whenever you are ready."],
    DENIED: ["About your application", "We are not able to approve your application this time."],
  }[d.status];
  return {
    subject: copy[0],
    body: (
      <Layout appUrl={d.appUrl} preview={copy[1]} title={copy[0]}>
        <P>Hi {d.name}. {copy[1]}</P>
        {d.note && <Quote>{d.note}</Quote>}
        {d.invite && <P>Join our Discord first. {d.invite.personal && "This invite is only for your Discord account, works once and lasts 7 days. If it has run out, open your application on the website for a new one."}</P>}
        {d.invite && <Cta href={d.invite.url}>Join our Discord</Cta>}
        <Cta href={`${d.appUrl}${d.status === "APPROVED" ? "/join" : "/apply"}`}>{d.status === "APPROVED" ? "How to connect" : "View my application"}</Cta>
      </Layout>
    ),
  };
};

export const ticketUpdate = (d: Base & { number: number; subjectLine: string; message: string; url: string; kind: "received" | "reply" }) => ({
  subject: `${d.kind === "received" ? "We have your ticket" : "New reply"} [#${d.number}] ${d.subjectLine}`,
  body: (
    <Layout appUrl={d.appUrl} preview={d.message.slice(0, 120)} title={d.kind === "received" ? `Ticket #${d.number} received` : `New reply on ticket #${d.number}`}>
      <P>Hi {d.name}. {d.kind === "received" ? "Thanks for writing in. Keep this email: the button below opens your ticket." : "Support replied:"}</P>
      <Quote>{d.message}</Quote>
      <Cta href={d.url}>Open my ticket</Cta>
    </Layout>
  ),
});

export const galleryDecision = (d: Base & { title: string; approved: boolean; note: string | null }) => ({
  subject: d.approved ? `Your shot is in the gallery: ${d.title}` : `About your gallery shot: ${d.title}`,
  body: (
    <Layout appUrl={d.appUrl} preview={d.title} title={d.approved ? "Your shot made the gallery" : "We did not use this one"}>
      <P>Hi {d.name}. {d.approved ? `"${d.title}" is live in the gallery with your name on it.` : `We are not adding "${d.title}" to the gallery.`}</P>
      {d.note && <Quote>{d.note}</Quote>}
      <Cta href={`${d.appUrl}/gallery`}>Open the gallery</Cta>
    </Layout>
  ),
});

export const deletionRequest = (d: Base & { done: boolean }) => ({
  subject: d.done ? "Your account has been deleted" : "We have your account deletion request",
  body: (
    <Layout appUrl={d.appUrl} preview="POPIA request" title={d.done ? "Account deleted" : "Deletion request received"}>
      <P>Hi {d.name}. {d.done ? "Your personal information has been removed. We keep invoices and payment records for five years because tax law requires it, without your Discord or game details." : "We will handle it within 30 days, and usually much sooner. Any active subscription is cancelled first. Reply to this email if you did not ask for this."}</P>
    </Layout>
  ),
});
