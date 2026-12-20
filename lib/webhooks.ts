import "server-only";
import { randomUUID } from "node:crypto";
import { AppError } from "./errors";
import { WebhookRejected, providerByName, type ProviderName } from "./payments";
import { processWebhook } from "./subscriptions/service";

const log = (level: string, data: object) => console[level === "error" ? "error" : "log"](JSON.stringify({ level, at: "webhook", ...data }));

/**
 * One path for every gateway. Anything we cannot verify gets a 400 and is
 * logged. A crash returns 500 so the gateway sends the event again.
 */
export async function handleWebhook(provider: ProviderName, req: Request) {
  const requestId = randomUUID();
  let event;
  try {
    event = await providerByName(provider).verifyWebhook(req);
  } catch (e) {
    if (e instanceof WebhookRejected) { log("warn", { requestId, provider, rejected: e.message }); return Response.json({ error: { code: "BAD_REQUEST", message: "Not verified." } }, { status: 400 }); }
    if (e instanceof AppError) return Response.json({ error: { code: e.code, message: e.message } }, { status: e.status });
    log("error", { requestId, provider, message: (e as Error).message });
    return Response.json({ error: { code: "INTERNAL", message: "Could not verify the event.", requestId } }, { status: 500 });
  }
  try {
    const { status } = await processWebhook(provider, event);
    log("info", { requestId, provider, event: event.id, type: event.type, status });
    return Response.json({ ok: true, status });
  } catch (e) {
    log("error", { requestId, provider, event: event.id, message: (e as Error).message, stack: (e as Error).stack?.split("\n").slice(0, 6) });
    return Response.json({ error: { code: "INTERNAL", message: "Could not process the event.", requestId } }, { status: 500 });
  }
}
