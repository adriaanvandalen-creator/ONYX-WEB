import "server-only";
import type { User } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { env } from "./env";
import { AppError, type ApiErrorBody } from "./errors";
import { clientIp } from "./ip";
import type { PermissionKey } from "./permissions";
import { rateLimit } from "./rate-limit";
import { assertStaff, getCurrentUser } from "./session";

type Params = Record<string, string>;
type AuthMode = "public" | "optional" | "user" | "staff";
type UserFor<A extends AuthMode> = A extends "public" ? null : A extends "optional" ? User | null : User;

interface RouteOptions<S extends z.ZodTypeAny, A extends AuthMode> {
  auth: A;
  permission?: PermissionKey;
  /** Validates the JSON body (or query string on GET). */
  schema?: S;
  /** `scope` separates buckets; keyed by user when signed in, otherwise by IP. */
  limit?: { scope: string; max: number; windowSeconds: number };
}
interface Ctx<S extends z.ZodTypeAny, A extends AuthMode> { req: NextRequest; params: Params; input: z.infer<S>; user: UserFor<A>; ip: string }

/** Blocks cross-site writes. Cookies are SameSite=Lax too; this is the second lock. */
export function assertSameOrigin(req: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") throw new AppError("FORBIDDEN", "Cross-site request blocked.");
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(env.APP_URL).origin && origin !== `${req.nextUrl.protocol}//${req.headers.get("host")}`) throw new AppError("FORBIDDEN", "Cross-site request blocked.");
  if (!site && !origin) throw new AppError("FORBIDDEN", "Missing request origin.");
}

/** MySQL names the index, such as "User_email_key" or "Account_provider_providerAccountId_key". The form needs the column. */
export const duplicateField = (target: unknown) => {
  const [first] = ([] as unknown[]).concat(target ?? []);
  return String(first ?? "").replace(/^.*\./, "").replace(/^[A-Z][A-Za-z]*_/, "").replace(/_(?:key|idx)$/, "").split("_")[0] || "value";
};

export function errorResponse(err: unknown, requestId: string): NextResponse<ApiErrorBody> {
  if (err instanceof AppError) return NextResponse.json({ error: { code: err.code, message: err.message, fields: err.fields, requestId } }, { status: err.status });
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const field = duplicateField(err.meta?.target);
      return NextResponse.json({ error: { code: "CONFLICT", message: `That ${field} is already in use.`, fields: { [field]: "Already in use" }, requestId } }, { status: 409 });
    }
    if (err.code === "P2025") return NextResponse.json({ error: { code: "NOT_FOUND", message: "That record no longer exists.", requestId } }, { status: 404 });
    if (err.code === "P2003") return NextResponse.json({ error: { code: "CONFLICT", message: "Something else still depends on this record.", requestId } }, { status: 409 });
  }
  const e = err as Error;
  console.error(JSON.stringify({ level: "error", requestId, message: e?.message, stack: e?.stack?.split("\n").slice(0, 8) }));
  return NextResponse.json({ error: { code: "INTERNAL", message: "Something went wrong on our side. Try again in a moment.", requestId } }, { status: 500 });
}

export function validate<S extends z.ZodTypeAny>(schema: S, data: unknown): z.infer<S> {
  const parsed = schema.safeParse(data);
  if (parsed.success) return parsed.data;
  const fields: Record<string, string> = {};
  for (const i of parsed.error.issues) fields[i.path.join(".") || "form"] ??= i.message;
  throw new AppError("VALIDATION", "Check the highlighted fields.", fields);
}

/** Wraps a route handler with auth, CSRF, rate limiting, Zod validation and one error shape. */
export function route<S extends z.ZodTypeAny = z.ZodTypeAny, A extends AuthMode = "public">(opts: RouteOptions<S, A>, handler: (ctx: Ctx<S, A>) => Promise<Response | object | null | void>) {
  return async (req: NextRequest, { params }: { params: Promise<Params> }): Promise<Response> => {
    const requestId = randomUUID();
    try {
      const ip = clientIp(req.headers);
      assertSameOrigin(req);
      let user: User | null = null;
      if (opts.auth === "staff") user = await assertStaff(opts.permission);
      else if (opts.auth !== "public") user = await getCurrentUser();
      if (opts.auth === "user" && !user) throw new AppError("UNAUTHENTICATED", "Sign in first.");
      if (opts.limit) {
        const { scope, max, windowSeconds } = opts.limit;
        const r = await rateLimit(`${scope}:${user?.id ?? ip}`, max, windowSeconds);
        if (!r.ok) {
          const res = errorResponse(new AppError("RATE_LIMITED", `Too many attempts. Try again in ${r.resetSeconds} seconds.`), requestId);
          res.headers.set("Retry-After", String(r.resetSeconds));
          return res;
        }
      }
      let input: unknown;
      if (opts.schema) {
        const raw = req.method === "GET" ? Object.fromEntries(req.nextUrl.searchParams) : await req.json().catch(() => { throw new AppError("BAD_REQUEST", "The request body is not valid JSON."); });
        input = validate(opts.schema, raw);
      }
      const result = await handler({ req, params: await params, input: input as z.infer<S>, user: user as UserFor<A>, ip });
      return result instanceof Response ? result : NextResponse.json(result ?? { ok: true });
    } catch (err) {
      return errorResponse(err, requestId);
    }
  };
}
