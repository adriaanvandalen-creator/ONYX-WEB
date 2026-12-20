import { getEntitlement } from "@/lib/entitlements";
import { serverApi } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ identifier: string }> }) {
  const identifier = decodeURIComponent((await params).identifier).slice(0, 100);
  return serverApi(req, { name: "entitlements", bucket: identifier }, async () => {
    const data = await getEntitlement(identifier);
    return Response.json(data, { status: data.active ? 200 : 404 });
  });
}
