import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { env } from "./env";

export interface RateResult { ok: boolean; remaining: number; resetSeconds: number }

/** Sliding window in process memory. Enough for a single server. */
const hits = new Map<string, number[]>();
let lastSweep = 0;

export function memoryLimit(key: string, limit: number, windowSeconds: number, now = Date.now()): RateResult {
  const windowMs = windowSeconds * 1000;
  if (now - lastSweep > 60_000) {
    lastSweep = now;
    for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > 3_600_000) hits.delete(k);
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  const ok = recent.length < limit;
  if (ok) recent.push(now);
  hits.set(key, recent);
  return { ok, remaining: Math.max(0, limit - recent.length), resetSeconds: Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000)) };
}

const upstash = new Map<string, Ratelimit>();

export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<RateResult> {
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) return memoryLimit(key, limit, windowSeconds);
  const id = `${limit}:${windowSeconds}`;
  let rl = upstash.get(id);
  if (!rl) {
    rl = new Ratelimit({ redis: new Redis({ url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN }), limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`), prefix: "onyx" });
    upstash.set(id, rl);
  }
  try {
    const r = await rl.limit(key);
    return { ok: r.success, remaining: r.remaining, resetSeconds: Math.max(1, Math.ceil((r.reset - Date.now()) / 1000)) };
  } catch (e) {
    // If Redis is down, fall back to local memory rather than dropping the limit.
    console.error("rate limiter unavailable, using memory", e);
    return memoryLimit(key, limit, windowSeconds);
  }
}
