import "server-only";

export type Effect = { name: string; run: () => Promise<unknown> };

/**
 * Runs the outside-world half of an action (emails, Discord, gateways) after its
 * database transaction has committed. One failing never blocks the others; the
 * nightly reconcile repairs Discord roles that were missed.
 */
export async function runEffects(effects: Effect[]) {
  const results = await Promise.allSettled(effects.map((e) => e.run()));
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error(JSON.stringify({ level: "error", effect: effects[i].name, message: (r.reason as Error)?.message }));
  });
}
