import "server-only";
import { randomUUID } from "node:crypto";
import { errorResponse } from "./api";
import { AppError } from "./errors";
import { serverKeyOk } from "./entitlements";
import { clientIp } from "./ip";
import { rateLimit } from "./rate-limit";

/** For the game server: bearer key, rate limit, one log line per call. No cookies, so no CSRF check. */
export async function serverApi(req: Request, opts: { name: string; bucket?: string }, run: (requestId: string) => Promise<Response>): Promise<Response> {
  const requestId = randomUUID(), ip = clientIp(req.headers), started = Date.now();
  let res: Response;
  try {
    if (!serverKeyOk(req.headers.get("authorization"))) {
      const r = await rateLimit(`v1:bad:${ip}`, 30, 60);
      throw r.ok ? new AppError("UNAUTHENTICATED", "Missing or wrong API key.") : new AppError("RATE_LIMITED", "Too many attempts.");
    }
    // 30 a minute for each player, with a ceiling for the whole server, so a full restart still gets everyone in.
    const [one, all] = await Promise.all([rateLimit(`v1:${opts.name}:${opts.bucket ?? ip}`, 30, 60), rateLimit(`v1:${opts.name}:all`, 1200, 60)]);
    if (!one.ok || !all.ok) throw new AppError("RATE_LIMITED", "Slow down and try again shortly.");
    res = await run(requestId);
  } catch (e) { res = errorResponse(e, requestId); }
  console.log(JSON.stringify({ level: "info", at: opts.name, requestId, ip, bucket: opts.bucket, status: res.status, ms: Date.now() - started }));
  res.headers.set("Cache-Control", "no-store");
  return res;
}
