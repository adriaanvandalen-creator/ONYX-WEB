import { PrismaClient, type Role } from "@prisma/client";
import { hash } from "bcryptjs";
import { randomBytes } from "node:crypto";
import { DEFAULT_PERMISSIONS, EDITABLE_ROLES, PERMISSION_KEYS } from "../lib/permissions";
import { settingsSchema } from "../lib/settings-schema";
import { FAQS, FEATURES, GALLERY, NEWS, NEWS_CATEGORIES, OWNERS, PACKAGES, RULES } from "./seed-data";

const prisma = new PrismaClient();
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Safe to run again: each section only fills in what is missing and never overwrites dashboard edits. */
async function main() {
  if (!(await prisma.staffMember.count())) await prisma.staffMember.createMany({ data: OWNERS });

  for (const [sortOrder, { perks, ...p }] of PACKAGES.entries()) {
    if (await prisma.package.findUnique({ where: { slug: p.slug } })) continue;
    await prisma.package.create({ data: { ...p, sortOrder, perks: { create: perks.map(([label, icon], i) => ({ label, icon, sortOrder: i })) } } });
  }

  if (!(await prisma.feature.count())) await prisma.feature.createMany({ data: FEATURES });
  if (!(await prisma.faq.count())) await prisma.faq.createMany({ data: Object.entries(FAQS).flatMap(([section, list]) => list.map(([question, answer], sortOrder) => ({ section, question, answer, sortOrder }))) });
  if (!(await prisma.galleryItem.count())) await prisma.galleryItem.createMany({ data: GALLERY });

  if (!(await prisma.ruleCategory.count())) {
    for (const [i, c] of RULES.entries()) {
      await prisma.ruleCategory.create({ data: { title: c.title, slug: slug(c.title), intro: c.intro, sortOrder: i, rules: { create: c.rules.map(([title, body], j) => ({ title, body, sortOrder: j })) } } });
    }
    await prisma.siteSetting.upsert({ where: { key: "system:rulesUpdatedAt" }, create: { key: "system:rulesUpdatedAt", value: new Date().toISOString() }, update: {} });
  }

  for (const [sortOrder, [name, s]] of NEWS_CATEGORIES.entries()) await prisma.newsCategory.upsert({ where: { slug: s }, create: { name, slug: s, sortOrder }, update: {} });
  if (!(await prisma.newsPost.count())) {
    for (const { category, daysAgo, ...n } of NEWS) {
      await prisma.newsPost.create({ data: { ...n, status: "PUBLISHED", publishedAt: new Date(Date.now() - daysAgo * 86_400_000), category: { connect: { slug: category } } } });
    }
  }

  const defaults: Record<string, object> = settingsSchema.parse(Object.fromEntries(Object.keys(settingsSchema.shape).map((k) => [k, {}])));
  for (const [key, value] of Object.entries(defaults)) await prisma.siteSetting.upsert({ where: { key }, create: { key, value }, update: {} });

  for (const role of EDITABLE_ROLES as Role[])
    for (const key of PERMISSION_KEYS) await prisma.permission.upsert({ where: { role_key: { role, key } }, create: { role, key, allowed: DEFAULT_PERMISSIONS[role].includes(key) }, update: {} });

  const email = (process.env.SEED_ADMIN_EMAIL || "admin@onyx.test").toLowerCase();
  if (!(await prisma.user.findUnique({ where: { email } }))) {
    const given = process.env.SEED_ADMIN_PASSWORD;
    const password = given || randomBytes(12).toString("base64url");
    // The made-up Discord ID lets this account test the checkout without a real Discord app.
    await prisma.user.create({ data: { email, name: "Test Admin", role: "OWNER", passwordHash: await hash(password, 12), discordId: "100000000000000001", discordTag: "test.admin", emailVerified: new Date() } });
    console.log(given ? `Test admin created: ${email} (password from SEED_ADMIN_PASSWORD)` : `Test admin created: ${email} / ${password}\nSave this password now. It is not shown again.`);
  }
  // A normal player for trying the site. Its password only works under `npm run dev` (see lib/auth.ts).
  const player = (process.env.SEED_PLAYER_EMAIL || "player@onyx.test").toLowerCase();
  if (process.env.SEED_PLAYER_PASSWORD && !(await prisma.user.findUnique({ where: { email: player } }))) {
    await prisma.user.create({ data: { email: player, name: "Test Player", role: "PLAYER", passwordHash: await hash(process.env.SEED_PLAYER_PASSWORD, 12), discordId: "100000000000000002", discordTag: "test.player", emailVerified: new Date() } });
    console.log(`Test player created: ${player} (password from SEED_PLAYER_PASSWORD)`);
  }
  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
