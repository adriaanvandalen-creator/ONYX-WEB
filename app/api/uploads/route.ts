import { AppError } from "@/lib/errors";
import { route } from "@/lib/api";
import type { PermissionKey } from "@/lib/permissions";
import { assertStaff } from "@/lib/session";
import { storeImage } from "@/lib/storage";

export const runtime = "nodejs";
const PLAYER = new Set(["gallery", "cars", "tickets"]);
const STAFF: Record<string, PermissionKey> = { packages: "canManageProducts", news: "canPublishNews", staff: "canManageContent", features: "canManageContent", seo: "canEditSettings" };

export const POST = route({ auth: "user", limit: { scope: "upload", max: 20, windowSeconds: 600 } }, async ({ req, user }) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file"), purpose = String(form?.get("purpose") ?? "");
  if (!(file instanceof File) || file.size === 0) throw new AppError("VALIDATION", "Choose an image first.");
  if (!PLAYER.has(purpose)) {
    if (!Object.hasOwn(STAFF, purpose)) throw new AppError("FORBIDDEN", "You cannot upload that here.");
    await assertStaff(STAFF[purpose]);
  }
  return storeImage(file, { purpose, userId: user.id, maxWidth: purpose === "staff" ? 1000 : 2000 });
});
