import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { getServerStatus } from "@/lib/fivem";

export const dynamic = "force-dynamic";
export const GET = route({ auth: "public", limit: { scope: "status", max: 60, windowSeconds: 60 } }, async () => NextResponse.json(await getServerStatus(), { headers: { "Cache-Control": "public, max-age=15, stale-while-revalidate=30" } }));
