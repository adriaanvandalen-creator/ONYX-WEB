import { revalidateTag } from "next/cache";
import { z } from "zod";
import { route, validate } from "@/lib/api";
import { audit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { providerStatus } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { settingsSchema, type SettingsGroup } from "@/lib/settings-schema";

export const PUT = route({ auth: "staff", permission: "canEditSettings", schema: z.record(z.string(), z.unknown()) }, async ({ params, input, user, ip }) => {
  const group = params.group as SettingsGroup;
  if (!Object.hasOwn(settingsSchema.shape, group)) throw new AppError("NOT_FOUND", "Unknown settings group.");
  const value = validate(settingsSchema.shape[group], input) as Record<string, unknown>;
  if (group === "billing" && value.provider !== "env" && !providerStatus()[value.provider as "payfast"]) throw new AppError("VALIDATION", "Add that gateway's keys to the server first.", { provider: "The keys for this gateway are missing" });
  await prisma.$transaction(async (tx) => {
    const before = await tx.siteSetting.findUnique({ where: { key: group } });
    await tx.siteSetting.upsert({ where: { key: group }, create: { key: group, value: value as object }, update: { value: value as object } });
    await audit({ actor: user, action: "settings.updated", entity: "SiteSetting", entityId: group, before: before?.value, after: value, ip }, tx);
  });
  revalidateTag("settings");
  if (group === "server") revalidateTag("fivem");
});
