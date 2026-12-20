import "server-only";
import type { Prisma, User } from "@prisma/client";
import { prisma, type Tx } from "./prisma";

const HIDDEN = new Set(["passwordHash", "access_token", "refresh_token", "id_token", "rawPayload", "providerToken", "accessToken"]);

/** JSON-safe copy without secrets. */
export function snapshot(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined || value === null) return undefined;
  return JSON.parse(JSON.stringify(value, (k, v) => (HIDDEN.has(k) || /webhookurl$/i.test(k) ? (v ? "[hidden]" : v) : v)));
}

interface AuditInput { actor?: Pick<User, "id" | "name" | "email"> | null; action: string; entity: string; entityId?: string | null; before?: unknown; after?: unknown; ip?: string }

export function audit(input: AuditInput, tx: Tx = prisma) {
  return tx.auditLog.create({
    data: { actorId: input.actor?.id ?? null, actorName: input.actor?.name ?? input.actor?.email ?? "System", action: input.action, entity: input.entity, entityId: input.entityId ?? null, before: snapshot(input.before), after: snapshot(input.after), ip: input.ip },
  });
}
