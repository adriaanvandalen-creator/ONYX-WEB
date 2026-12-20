/**
 * The client address as seen by the outermost proxy we trust. Entries further
 * left in X-Forwarded-For are supplied by the client and can be forged.
 */
export function clientIp(headers: Headers, trusted = Number(process.env.TRUSTED_PROXY_COUNT ?? 1)): string {
  if (trusted > 0) {
    const chain = (headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const ip = chain[Math.max(0, chain.length - trusted)];
    if (ip) return ip.replace(/^::ffff:/, "");
  }
  return headers.get("x-real-ip")?.replace(/^::ffff:/, "") ?? "unknown";
}

const toInt = (ip: string) => ip.split(".").reduce((n, o) => n * 256 + Number(o), 0);

/** IPv4 CIDR membership. */
export function inCidr(ip: string, cidr: string) {
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return false;
  const [base, bits = "32"] = cidr.split("/");
  const size = 2 ** (32 - Number(bits));
  return Math.floor(toInt(ip) / size) === Math.floor(toInt(base) / size);
}
