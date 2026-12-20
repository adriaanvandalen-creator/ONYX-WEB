import { revalidateTag } from "next/cache";
import { cronKeyOk } from "@/lib/entitlements";
import { setSystemValue } from "@/lib/settings";
import { reconcile } from "@/lib/subscriptions/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

async function run(req: Request) {
  if (!cronKeyOk(req.headers.get("authorization"))) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Missing or wrong cron secret." } }, { status: 401 });
  const started = Date.now();
  try {
    const report = await reconcile();
    await setSystemValue("lastCron", { at: new Date().toISOString(), ok: true, ms: Date.now() - started, report });
    if (report.postsPublished) revalidateTag("news");
    if (report.expired) revalidateTag("packages");
    return Response.json({ ok: true, report });
  } catch (e) {
    console.error(JSON.stringify({ level: "error", at: "cron", message: (e as Error).message, stack: (e as Error).stack?.split("\n").slice(0, 6) }));
    await setSystemValue("lastCron", { at: new Date().toISOString(), ok: false, ms: Date.now() - started, error: (e as Error).message.slice(0, 300) }).catch(() => {});
    return Response.json({ error: { code: "INTERNAL", message: "The nightly job failed." } }, { status: 500 });
  }
}
// Vercel Cron sends GET. Everyone else can POST.
export const GET = run;
export const POST = run;
