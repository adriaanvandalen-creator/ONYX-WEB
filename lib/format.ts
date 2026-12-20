export const TIME_ZONE = "Africa/Johannesburg";

const zar = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", minimumFractionDigits: 2 });

/**
 * Cents to "R250.00". Intl's en-ZA output is "R 250,00" on current ICU data, so
 * the parts are reassembled into the brand format: no space, decimal point,
 * thin space between thousands.
 */
export function formatZAR(cents: number) {
  const parts = zar.formatToParts(Math.abs(cents) / 100);
  const get = (type: string) => parts.filter((p) => p.type === type).map((p) => p.value);
  const sign = cents < 0 ? "-" : "";
  return `${sign}${get("currency")[0]}${get("integer").join("\u202f")}.${get("fraction")[0]}`;
}

/** "250", "250.5" or "R1 250,50" to integer cents. Returns null when it is not an amount. */
export function parseZAR(input: string | number): number | null {
  const s = String(input).replace(/[R\s\u00a0\u202f]/gi, "").replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null;
  const [r, c = ""] = s.split(".");
  return Number(r) * 100 + Number(c.padEnd(2, "0"));
}

type D = Date | string | number;
const fmt = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, ...o });
  return (d: D) => f.format(new Date(d));
};
export const formatDate = fmt({ day: "numeric", month: "long", year: "numeric" });
export const formatDateShort = fmt({ day: "2-digit", month: "short", year: "numeric" });
export const formatDateTime = fmt({ day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
export const formatMonth = fmt({ month: "short", year: "2-digit" });

/** A SAST wall-clock value for <input type="datetime-local">. */
export function toSastInput(d: D) {
  return new Date(new Date(d).getTime() + 2 * 3600_000).toISOString().slice(0, 16);
}
/** Reads a datetime-local value as SAST. South Africa has no daylight saving. */
export function fromSastInput(v: string) {
  return new Date(`${v.length === 10 ? `${v}T00:00` : v.slice(0, 16)}:00+02:00`);
}

export function timeAgo(d: D, now = Date.now()) {
  const s = Math.round((now - new Date(d).getTime()) / 1000);
  if (s < 60) return "just now";
  for (const [unit, size] of [["minute", 60], ["hour", 3600], ["day", 86400]] as const) {
    const n = Math.floor(s / size);
    const limit = unit === "minute" ? 60 : unit === "hour" ? 24 : 14;
    if (n < limit) return `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  }
  return formatDateShort(d);
}

export function readingTime(html: string) {
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function formatDuration(seconds: number) {
  const d = Math.floor(seconds / 86400), h = Math.floor((seconds % 86400) / 3600), m = Math.floor((seconds % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

export const INTERVAL_LABEL = { MONTHLY: "per month", QUARTERLY: "per quarter", YEARLY: "per year" } as const;
