import { z } from "zod";

const bool = z.string().optional().transform((v) => v === "true" || v === "1");
const opt = z.string().optional().transform((v) => v?.trim() || undefined);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.string().url().default("http://localhost:3000").transform((v) => v.replace(/\/$/, "")),
  DATABASE_URL: z.string({ message: "DATABASE_URL is required" }).regex(/^mysql:\/\//, "DATABASE_URL must start with mysql://"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  TRUSTED_PROXY_COUNT: z.coerce.number().int().min(0).default(1),

  AUTH_DISCORD_ID: opt, AUTH_DISCORD_SECRET: opt,
  DISCORD_BOT_TOKEN: opt, DISCORD_GUILD_ID: opt,
  OWNER_DISCORD_IDS: z.string().optional().transform((v) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean)),

  PAYMENT_PROVIDER: z.enum(["mock", "payfast", "paystack"]).default("mock"),
  ALLOW_MOCK_PAYMENTS: bool,
  PAYFAST_MERCHANT_ID: opt, PAYFAST_MERCHANT_KEY: opt, PAYFAST_PASSPHRASE: opt, PAYFAST_SANDBOX: bool,
  PAYSTACK_SECRET_KEY: opt,

  FIVEM_SERVER_ADDRESS: opt,
  SERVER_API_KEY: opt, CRON_SECRET: opt,

  RESEND_API_KEY: opt, SMTP_HOST: opt, SMTP_PORT: z.coerce.number().default(587), SMTP_USER: opt, SMTP_PASSWORD: opt,
  EMAIL_FROM: z.string().default("ONYX RP <noreply@example.com>"),

  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  STORAGE_LOCAL_DIR: z.string().default("./storage/uploads"),
  S3_ENDPOINT: opt, S3_REGION: z.string().default("auto"), S3_BUCKET: opt, S3_ACCESS_KEY_ID: opt, S3_SECRET_ACCESS_KEY: opt,

  UPSTASH_REDIS_REST_URL: opt, UPSTASH_REDIS_REST_TOKEN: opt,
}).superRefine((e, ctx) => {
  const need = (cond: boolean, keys: (keyof typeof e)[], why: string) => {
    if (!cond) return;
    for (const k of keys) if (!e[k]) ctx.addIssue({ code: "custom", path: [k], message: `${k} is required ${why}` });
  };
  need(e.PAYMENT_PROVIDER === "payfast", ["PAYFAST_MERCHANT_ID", "PAYFAST_MERCHANT_KEY", "PAYFAST_PASSPHRASE"], "when PAYMENT_PROVIDER is payfast");
  need(e.PAYMENT_PROVIDER === "paystack", ["PAYSTACK_SECRET_KEY"], "when PAYMENT_PROVIDER is paystack");
  need(e.STORAGE_DRIVER === "s3", ["S3_BUCKET", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"], "when STORAGE_DRIVER is s3");
  for (const k of ["SERVER_API_KEY", "CRON_SECRET"] as const)
    if (e[k] && e[k].length < 24) ctx.addIssue({ code: "custom", path: [k], message: `${k} must be at least 24 characters` });
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function loadEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment. Fix these in .env:\n${lines}`);
  }
  return (cached = parsed.data);
}

/** Validated on first use, and at server start through instrumentation.ts. Server only. */
export const env = new Proxy({} as Env, { get: (_, key) => loadEnv()[key as keyof Env] });
