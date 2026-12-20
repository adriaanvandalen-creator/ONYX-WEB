import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { prisma } from "./prisma";
import { resolveSettings, type Settings } from "./settings-schema";

const load = unstable_cache(async () => prisma.siteSetting.findMany({ select: { key: true, value: true } }), ["settings-rows"], { tags: ["settings"], revalidate: 300 });
/** Defaults are filled in after the cache, so a setting added in an update is never missing from an older cached copy. */
export const getSettings = cache(async (): Promise<Settings> => resolveSettings(await load()));

/** Values the system writes itself: last cron run, rules publish time. Never cached. */
export async function getSystemValue<T>(key: string): Promise<T | null> {
  const row = await prisma.siteSetting.findUnique({ where: { key: `system:${key}` } });
  return (row?.value as T) ?? null;
}
export async function setSystemValue(key: string, value: object | string | number) {
  await prisma.siteSetting.upsert({ where: { key: `system:${key}` }, create: { key: `system:${key}`, value }, update: { value } });
}
