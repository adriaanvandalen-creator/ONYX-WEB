import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: { alias: { "@": here("./"), "server-only": here("./tests/server-only.ts") } },
  esbuild: { jsx: "automatic" },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Made-up values. Tests never open a database or a network connection.
    env: { DATABASE_URL: "mysql://test:test@127.0.0.1:1/test", AUTH_SECRET: "test-only-secret-that-is-long-enough-to-pass", APP_URL: "https://onyx.test" },
  },
});
