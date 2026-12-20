import { z } from "zod";

const text = (max = 200) => z.string().trim().max(max);
const url = z.union([z.literal(""), z.string().trim().url("Enter a full address starting with https://").max(500).refine((u) => /^https?:\/\//.test(u), "Must start with https://")]);
const snowflake = z.union([z.literal(""), z.string().trim().regex(/^\d{15,22}$/, "Discord IDs are 15 to 22 digits")]);
const webhook = z.union([z.literal(""), z.string().trim().regex(/^https:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/, "Paste the full Discord webhook URL")]);
const email = z.union([z.literal(""), z.string().trim().email("Enter a valid email address")]);

/** Every editable site setting, with the value used until someone changes it. One SiteSetting row per group. */
export const settingsSchema = z.object({
  general: z.object({
    serverName: text(60).min(1).default("ONYX RP"),
    heroHeadline: text(24).min(1).default("ONYX RP"),
    heroFact: text(90).default("South African GTA V roleplay on FiveM"),
    heroSubline: text(120).default("Support Our City · Be Part Of Something Bigger"),
    scriptLine: text(60).default("Be Royal..."),
    introTitle: text(60).default("Welcome to the city"),
    introBody: text(1500).default(
      "ONYX RP is a proudly South African roleplay server built by the Botha family for people who want more than a quick robbery and a respawn.\n\nClock in at a legal job, run a business, join the force, or take turf the hard way. Your character's story carries on after you log off, and the people you met last night will remember you tomorrow.",
    ),
  }),
  server: z.object({
    address: z.union([z.literal(""), z.string().trim().regex(/^[a-z0-9.-]+(?::\d{2,5})?$/i, "Use an IP or hostname, with an optional :port")]).default(""),
    cfxCode: z.union([z.literal(""), z.string().trim().regex(/^[a-z0-9]{4,10}$/i, "Just the code after cfx.re/join/")]).default(""),
    maxPlayers: z.coerce.number().int().min(1).max(2048).default(128),
  }),
  discord: z.object({
    inviteUrl: url.default(""),
    supportersChannelId: snowflake.default(""),
    staffChannelId: snowflake.default(""),
    supportersWebhookUrl: webhook.default(""),
    staffWebhookUrl: webhook.default(""),
    whitelistRoleId: snowflake.default(""),
    inviteChannelId: snowflake.default(""),
  }),
  socials: z.object({ youtube: url.default(""), tiktok: url.default(""), instagram: url.default(""), facebook: url.default(""), twitch: url.default("") }),
  highlights: z.object({
    word1: text(12).default("Mzansi"), line1: text(80).default("Proudly South African, playing on our own time"),
    word2: text(12).default("Vetted"), line2: text(80).default("Staff read every application before you play"),
    word3: text(12).default("Walk-in"), line3: text(80).default("Shops, clubs and homes with no loading screen"),
    word4: text(12).default("New cars"), line4: text(80).default("Every month, many of them picked by players"),
  }),
  banner: z.object({ enabled: z.boolean().default(false), text: text(160).default(""), link: text(300).default(""), tone: z.enum(["violet", "magenta", "gold", "danger"]).default("violet") }),
  maintenance: z.object({ enabled: z.boolean().default(false), message: text(400).default("We are busy upgrading the city. Back soon.") }),
  seo: z.object({
    title: text(70).default("ONYX RP | South African FiveM roleplay"),
    description: text(170).default("Proudly South African 18+ GTA V roleplay on FiveM. Custom MLOs, police and EMS, gangs, legal jobs, businesses and events. Apply, join the Discord and connect."),
    ogImage: text(500).default(""),
  }),
  email: z.object({ replyTo: email.default(""), supportAddress: email.default("") }),
  billing: z.object({
    provider: z.enum(["env", "payfast", "paystack", "mock"]).default("env"),
    businessName: text(120).default("ONYX RP"),
    businessAddress: text(300).default(""),
    vatEnabled: z.boolean().default(false),
    vatNumber: text(20).default(""),
    vatRate: z.coerce.number().min(0).max(30).default(0),
  }),
  legal: z.object({ informationOfficer: text(120).default(""), informationOfficerEmail: email.default("") }),
});

export type Settings = z.infer<typeof settingsSchema>;
export type SettingsGroup = keyof Settings;

/** Merges stored rows over defaults. One bad stored value falls back for its own group only. */
export function resolveSettings(rows: { key: string; value: unknown }[]): Settings {
  const stored = new Map(rows.map((r) => [r.key, r.value]));
  const out: Record<string, unknown> = {};
  for (const [key, schema] of Object.entries(settingsSchema.shape)) {
    const parsed = schema.safeParse(stored.get(key) ?? {});
    out[key] = parsed.success ? parsed.data : schema.parse({});
  }
  return out as Settings;
}
