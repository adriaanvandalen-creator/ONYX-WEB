/** Runs once when the server starts. Refuses to boot with a broken environment. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.SKIP_ENV_VALIDATION === "1") return;
  const { loadEnv } = await import("@/lib/env");
  loadEnv();
}

/** Server errors are logged with the same digest the visitor sees on the error page. */
export function onRequestError(err: unknown, request: { path: string; method: string }) {
  const e = err as Error & { digest?: string };
  console.error(JSON.stringify({ level: "error", requestId: e.digest, method: request.method, path: request.path.split("?")[0], message: e.message, stack: e.stack?.split("\n").slice(0, 6) }));
}
