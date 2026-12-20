import type { FieldDef } from "@/components/dashboard/forms";
import type { SettingsGroup } from "../settings-schema";

interface Section { group: SettingsGroup; title: string; intro?: string; fields: FieldDef[] }
const url = (name: string, label: string): FieldDef => ({ name, label, type: "url", placeholder: "https://", half: true });

/** The settings screens, one tab per entry. Every field maps to lib/settings-schema. */
export const SETTINGS_TABS: { key: string; label: string; sections: Section[] }[] = [
  { key: "general", label: "General", sections: [
    { group: "general", title: "Name and home page", fields: [
      { name: "serverName", label: "Server name", required: true, half: true }, { name: "heroHeadline", label: "Big headline", required: true, half: true },
      { name: "heroFact", label: "Line above the headline" }, { name: "heroSubline", label: "Line under the headline" }, { name: "scriptLine", label: "Tagline in the footer", half: true }, { name: "introTitle", label: "Welcome heading", half: true }, { name: "introBody", label: "Welcome text", type: "textarea", rows: 8 },
    ] },
    { group: "banner", title: "Announcement bar", intro: "A bar across the top of every page.", fields: [{ name: "enabled", label: "Show the bar", type: "switch" }, { name: "text", label: "Text" }, { name: "link", label: "Link (optional)", half: true, hint: "For example /news or a full address." }, { name: "tone", label: "Colour", type: "select", options: [["violet", "Purple"], ["magenta", "Pink"], ["gold", "Gold"], ["danger", "Red"]], half: true }] },
    { group: "maintenance", title: "Maintenance mode", intro: "Visitors see a holding page. Signed-in staff still see the whole website, and payments keep working.", fields: [{ name: "enabled", label: "Close the website to visitors", type: "switch" }, { name: "message", label: "Message", type: "textarea", rows: 3 }] },
  ] },
  { key: "server", label: "Server and Discord", sections: [
    { group: "server", title: "Game server", fields: [{ name: "address", label: "IP address and port", half: true, placeholder: "102.0.0.1:30120", hint: "Used for the live player count." }, { name: "cfxCode", label: "Cfx.re join code", half: true, hint: "The part after cfx.re/join/." }, { name: "maxPlayers", label: "Player slots", type: "number", half: true, hint: "Only used while the server does not answer." }] },
    { group: "discord", title: "Discord", intro: "Announcements use the webhook when one is set, or else the bot with the channel ID.", fields: [{ name: "inviteUrl", label: "Invite link", type: "url", placeholder: "https://discord.gg/" }, { name: "supportersChannelId", label: "Supporters channel ID", half: true }, { name: "staffChannelId", label: "Staff channel ID", half: true }, { name: "supportersWebhookUrl", label: "Supporters webhook", half: true }, { name: "staffWebhookUrl", label: "Staff webhook", half: true }, { name: "whitelistRoleId", label: "Whitelist role ID", half: true, hint: "Given when an application is approved." }, { name: "inviteChannelId", label: "Channel for personal invites", half: true, hint: "Approved players get a one-time invite to this channel. Leave it empty to use your welcome channel." }] },
    { group: "socials", title: "Social pages", intro: "Empty ones are left out of the footer.", fields: [url("youtube", "YouTube"), url("tiktok", "TikTok"), url("instagram", "Instagram"), url("facebook", "Facebook"), url("twitch", "Twitch")] },
  ] },
  { key: "highlights", label: "Highlights", sections: [{ group: "highlights", title: "Four highlights on the home page", intro: "Big words over the photo, each with a line under it. A number works too, as long as it is true. Leave a word empty to take it out.", fields: [1, 2, 3, 4].flatMap((n): FieldDef[] => [{ name: `word${n}`, label: `Big word ${n}`, half: true, hint: "Up to 12 characters." }, { name: `line${n}`, label: `Line under it`, half: true }]) }] },
  { key: "billing", label: "Payments", sections: [{ group: "billing", title: "Gateway and invoices", fields: [
    { name: "provider", label: "Payment gateway", type: "select", options: [["env", "What the server is set to"], ["payfast", "PayFast"], ["paystack", "Paystack"], ["mock", "Test payments, no real money"]], hint: "Running subscriptions stay with the gateway they started on." },
    { name: "businessName", label: "Business name on invoices", half: true }, { name: "businessAddress", label: "Business address", half: true }, { name: "vatEnabled", label: "Registered for VAT", type: "switch", hint: "Prices already include VAT. Invoices then show how much of it is VAT." }, { name: "vatNumber", label: "VAT number", half: true, when: ["vatEnabled", true] }, { name: "vatRate", label: "VAT rate in percent", type: "number", half: true, when: ["vatEnabled", true] },
  ] }] },
  { key: "seo", label: "Google and sharing", sections: [{ group: "seo", title: "How the site looks in Google and in shared links", fields: [{ name: "title", label: "Title", hint: "Up to 70 characters." }, { name: "description", label: "Description", type: "textarea", rows: 3, hint: "Up to 170 characters." }, { name: "ogImage", label: "Picture for shared links", type: "image", purpose: "seo", hint: "1200 by 630 works best. Without one, the site makes its own." }] }] },
  { key: "legal", label: "Email and legal", sections: [
    { group: "email", title: "Email", intro: "The address emails are sent from is set on the server.", fields: [{ name: "replyTo", label: "Replies go to", type: "email", half: true }, { name: "supportAddress", label: "Support address shown to players", type: "email", half: true }] },
    { group: "legal", title: "POPIA information officer", intro: "The law asks you to name this person in the privacy policy.", fields: [{ name: "informationOfficer", label: "Name", half: true }, { name: "informationOfficerEmail", label: "Email", type: "email", half: true }] },
  ] },
];
