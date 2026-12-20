import { z } from "zod";
import { MIN_AGE } from "../age";

/** Shapes shared by browser forms and the API that receives them. */

const line = (max: number, min = 1, message = "Required") => z.string().trim().min(min, message).max(max, `Keep it under ${max} characters`);
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const longText = (minWords: number, max = 6000) => z.string().trim().max(max, `Keep it under ${max} characters`).refine((s) => words(s) >= minWords, `Write at least ${minWords} words`);
const mediaRef = z.string().regex(/^media:[\w-]+\/[\w-]+\.webp$/);
const httpUrl = z.union([z.literal(""), z.string().trim().max(500).url("Enter a full link starting with https://").refine((u) => /^https?:\/\//i.test(u), "Links must start with https://")]);

export const applicationSteps = [
  z.object({
    discord: line(80),
    age: z.coerce.number({ message: "Enter your age" }).int("Enter a whole number").min(MIN_AGE, `ONYX RP is an ${MIN_AGE}+ server. You must be ${MIN_AGE} or older to apply`).max(99, "Enter your real age"),
    timezone: line(60),
    foundUs: line(200),
  }),
  z.object({
    previousServers: line(1000, 2, "Tell us where you have played, or write none"),
    hours: z.coerce.number({ message: "Enter a number" }).int().min(0, "Enter a number").max(50_000, "That is a lot of hours. Check the number"),
    characters: line(1500, 10, "Tell us a little about the characters you have played"),
  }),
  z.object({
    rp: longText(8), metagaming: longText(8), powergaming: longText(8), failRp: longText(8), nvl: longText(8), vdmRdm: longText(8),
  }),
  z.object({ scenario1: longText(40), scenario2: longText(40) }),
  z.object({ characterName: line(60, 3, "Give your character a first and last name"), backstory: longText(150, 12_000) }),
  z.object({ rulesAgreed: z.literal(true, { message: `Confirm that you are ${MIN_AGE} or older and accept the rules` }) }),
] as const;
export const applicationSchema = applicationSteps[0].extend(applicationSteps[1].shape).extend(applicationSteps[2].shape).extend(applicationSteps[3].shape).extend(applicationSteps[4].shape).extend(applicationSteps[5].shape);
export type ApplicationAnswers = z.infer<typeof applicationSchema>;

export const SCENARIOS = [
  "You are driving home after a legal shift when a masked group blocks the road and points guns at you. You have R15,000 cash and a legal pistol in your glovebox. What do you do, and why?",
  "You see on a friend's stream that a rival gang is planning to rob your warehouse tonight. An hour later you are in the city, standing outside that warehouse. How do you play it?",
];
export const QUESTION_LABELS: Record<keyof ApplicationAnswers, string> = {
  discord: "Discord username", age: "Age", timezone: "Time zone", foundUs: "How did you find us?",
  previousServers: "Previous RP servers", hours: "Hours of roleplay", characters: "Characters played",
  rp: "What is roleplay?", metagaming: "What is metagaming?", powergaming: "What is powergaming?", failRp: "What is fail RP?", nvl: "What is NVL?", vdmRdm: "What are VDM and RDM?",
  scenario1: "Scenario 1", scenario2: "Scenario 2", characterName: "Character name", backstory: "Backstory", rulesAgreed: `Is ${MIN_AGE} or older and agreed to the rules`,
};

export const checkoutSchema = z.object({ packageId: z.string().min(1).max(40), promoCode: z.string().trim().max(40).optional(), acceptTerms: z.literal(true, { message: "Accept the terms to continue" }) });
export const quoteSchema = z.object({ packageId: z.string().min(1).max(40), promoCode: z.string().trim().min(1, "Enter a code").max(40) });

export const carRequestSchema = z.object({
  carName: line(80, 2, "Which car would you like?"),
  referenceUrl: httpUrl.optional().default(""),
  imageUrls: z.array(mediaRef).max(4, "Up to 4 images").default([]),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const TICKET_CATEGORIES = ["Billing", "Technical", "Report a player", "Ban appeal", "Gang registration", "Account and privacy", "Other"] as const;
export const ticketSchema = z.object({
  category: z.enum(TICKET_CATEGORIES, { message: "Pick a category" }),
  subject: line(120, 4, "Give your ticket a short subject"),
  description: line(5000, 15, "Tell us a bit more so we can help"),
  attachment: z.union([z.literal(""), mediaRef]).optional().default(""),
  name: z.string().trim().max(80).optional().default(""),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Enter a valid email address").max(200)]).optional().default(""),
});
export const ticketReplySchema = z.object({ body: line(5000, 1, "Write a message first"), attachment: z.union([z.literal(""), mediaRef]).optional().default(""), token: z.string().max(100).optional() });

export const GALLERY_CATEGORIES = ["City Life", "Cars", "Houses", "Emergency", "Gangs", "Interiors", "Events"] as const;
export const gallerySubmitSchema = z.object({ title: line(80, 3, "Give your shot a title"), category: z.enum(GALLERY_CATEGORIES), image: mediaRef, rights: z.literal(true, { message: "Confirm that this is your own screenshot" }) });

export const CANCEL_REASONS = ["Too expensive", "Not playing as much", "Missing something I wanted", "Had a problem with the server", "Switching tier", "Other"] as const;
export const cancelSchema = z.object({ reason: z.enum(CANCEL_REASONS, { message: "Pick a reason" }), detail: z.string().trim().max(500).optional() });
export const accountSettingsSchema = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email address").max(200), emailUpdates: z.boolean(), emailNews: z.boolean() });
