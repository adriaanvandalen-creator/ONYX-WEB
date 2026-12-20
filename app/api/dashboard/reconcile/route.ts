import { revalidateTag } from "next/cache";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { setSystemValue } from "@/lib/settings";
import { reconcile } from "@/lib/subscriptions/service";

export const maxDuration = 300;
/** Runs the nightly job now. */
export const POST = route({ auth: "staff", permission: "canEditSettings", limit: { scope: "reconcile", max: 3, windowSeconds: 60 } }, async ({ user, ip }) => {
  const started = Date.now(), report = await reconcile();
  await setSystemValue("lastCron", { at: new Date().toISOString(), ok: true, ms: Date.now() - started, report });
  await audit({ actor: user, action: "job.reconcile", entity: "System", after: report, ip });
  revalidateTag("news"); revalidateTag("packages");
  return { report };
});
