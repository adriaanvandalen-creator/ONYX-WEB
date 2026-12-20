import type { ApiErrorBody, ErrorCode } from "./errors";

/** What a failed request looks like in the browser. `fields` maps input names to messages. */
export class ApiError extends Error {
  constructor(readonly code: ErrorCode | "NETWORK", message: string, readonly fields: Record<string, string> = {}, readonly status = 0) {
    super(message);
  }
}

/** Calls this site's own API and turns every failure into an ApiError with a message people can read. */
export async function api<T = { ok: true }>(url: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const form = opts.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method ?? (opts.body === undefined ? "GET" : "POST"),
      headers: opts.body !== undefined && !form ? { "Content-Type": "application/json" } : undefined,
      body: opts.body === undefined ? undefined : form ? (opts.body as FormData) : JSON.stringify(opts.body),
    });
  } catch {
    throw new ApiError("NETWORK", "We could not reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (res.ok) return data as T;
  const err = (data as ApiErrorBody | null)?.error;
  throw new ApiError(err?.code ?? "INTERNAL", err?.message ?? "Something went wrong. Try again in a moment.", err?.fields, res.status);
}

export interface Uploaded { ref: string; url: string; width: number; height: number }
export function uploadImage(file: File, purpose: string) {
  const body = new FormData();
  body.set("file", file);
  body.set("purpose", purpose);
  return api<Uploaded>("/api/uploads", { body });
}
export const messageOf = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again in a moment.");
