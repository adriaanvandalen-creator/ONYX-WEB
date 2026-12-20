import { route } from "@/lib/api";
import { moveCarRequest } from "@/lib/car-requests";
import { AppError } from "@/lib/errors";
import { carMoveSchema } from "@/lib/validation/dashboard";

export const POST = route({ auth: "staff", permission: "canApproveCars", schema: carMoveSchema }, async ({ params, input, user, ip }) => {
  if (input.status === "REJECTED" && !input.note) throw new AppError("VALIDATION", "Tell the player why.", { note: "Tell the player why" });
  await moveCarRequest(params.id, input.status, { note: input.note || undefined, actor: user, ip });
});
