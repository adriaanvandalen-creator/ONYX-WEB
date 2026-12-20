import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { errorResponse } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { getObject, verifyMedia } from "@/lib/storage";

export const runtime = "nodejs";

/** Serves uploads. Every link is signed and runs out, so private files cannot be guessed or kept. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ key: string[] }> }) {
  try {
    const key = (await params).key.join("/");
    const exp = Number(req.nextUrl.searchParams.get("e")), sig = req.nextUrl.searchParams.get("s") ?? "";
    if (!/^[\w-]+\/[\w-]+\.webp$/.test(key) || !verifyMedia(key, exp, sig)) throw new AppError("NOT_FOUND", "File not found.");
    const body = await getObject(key);
    const left = Math.max(0, Math.floor(exp - Date.now() / 1000));
    return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/webp", "Content-Length": String(body.length), "Cache-Control": `private, max-age=${left}, immutable`, "X-Robots-Tag": "noindex" } });
  } catch (e) {
    return errorResponse(e, randomUUID());
  }
}
