import { z } from "zod";
import { validate } from "@/lib/api";
import { consumeLinkCode } from "@/lib/entitlements";
import { AppError } from "@/lib/errors";
import { serverApi } from "@/lib/server-api";

export const dynamic = "force-dynamic";
const schema = z.object({ code: z.string().trim().regex(/^[A-Za-z0-9]{6}$/, "Codes have 6 letters and numbers"), identifiers: z.array(z.string().max(100)).min(1).max(12) });

/** Called by the game server when a player types /link CODE. */
export async function POST(req: Request) {
  return serverApi(req, { name: "link" }, async () => {
    const body = await req.json().catch(() => { throw new AppError("BAD_REQUEST", "The request body is not valid JSON."); });
    const input = validate(schema, body);
    return Response.json(await consumeLinkCode(input.code, input.identifiers));
  });
}
