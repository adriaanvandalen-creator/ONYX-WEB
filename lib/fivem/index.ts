import "server-only";
import { unstable_cache } from "next/cache";
import { env } from "../env";
import { getSettings } from "../settings";

export interface ServerStatus {
  state: "online" | "offline" | "unconfigured";
  players: number;
  maxPlayers: number;
  queue: number | null;
  uptime: string | null;
  address: string;
  connectUrl: string | null;
  checkedAt: string;
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(4000), cache: "no-store", redirect: "error" });
  if (!res.ok) throw new Error(`${res.status}`);
  return (await res.json()) as T;
}

/** Address players type or click, whichever of IP and cfx.re code is set. */
export function connectTarget(address: string, cfxCode: string) {
  return cfxCode ? { label: `cfx.re/join/${cfxCode}`, url: `fivem://connect/cfx.re/join/${cfxCode}` } : address ? { label: address, url: `fivem://connect/${address}` } : { label: "", url: null };
}

const fetchStatus = unstable_cache(
  async (address: string, cfxCode: string, max: number): Promise<ServerStatus> => {
    const target = connectTarget(address, cfxCode);
    const base = { players: 0, maxPlayers: max, queue: null, uptime: null, address: target.label, connectUrl: target.url, checkedAt: new Date().toISOString() };
    if (!address) return { ...base, state: "unconfigured" };
    const origin = `http://${address.includes(":") ? address : `${address}:30120`}`;
    const [players, info, dynamic] = await Promise.allSettled([
      getJson<unknown[]>(`${origin}/players.json`),
      getJson<{ vars?: Record<string, string> }>(`${origin}/info.json`),
      getJson<{ clients?: number; sv_maxclients?: string | number; hostname?: string }>(`${origin}/dynamic.json`),
    ]);
    if (players.status === "rejected" && info.status === "rejected" && dynamic.status === "rejected") return { ...base, state: "offline" };
    const dyn = dynamic.status === "fulfilled" ? dynamic.value : {};
    const vars = info.status === "fulfilled" ? (info.value.vars ?? {}) : {};
    const online = dyn.clients ?? (players.status === "fulfilled" && Array.isArray(players.value) ? players.value.length : 0);
    // FiveM does not report a queue or uptime itself. The Lua resource in the README publishes both as server info.
    const queue = vars.Queue ?? dyn.hostname?.match(/queue:?\s*(\d+)/i)?.[1];
    return {
      ...base,
      state: "online",
      players: Number(online) || 0,
      maxPlayers: Number(dyn.sv_maxclients ?? vars.sv_maxClients) || max,
      queue: queue !== undefined && /^\d+$/.test(queue) ? Number(queue) : null,
      uptime: vars.Uptime?.slice(0, 20) ?? null,
    };
  },
  ["fivem-status"],
  { revalidate: 30, tags: ["fivem"] },
);

export async function getServerStatus() {
  const { server } = await getSettings();
  return fetchStatus(env.FIVEM_SERVER_ADDRESS ?? server.address, server.cfxCode, server.maxPlayers);
}

