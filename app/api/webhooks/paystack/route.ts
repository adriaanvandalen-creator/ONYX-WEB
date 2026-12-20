import { handleWebhook } from "@/lib/webhooks";

export const runtime = "nodejs";
export const POST = (req: Request) => handleWebhook("paystack", req);
