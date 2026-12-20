import "server-only";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
function createClient() {
  // Read committed: after waiting for a locked row, the next read sees what the other request saved. MySQL's own
  // default keeps showing the old picture, and newer MariaDB versions then refuse the write.
  const client = new PrismaClient({ log: ["warn", "error"], transactionOptions: { isolationLevel: "ReadCommitted", maxWait: 5_000, timeout: 15_000 } });
  // A remote MariaDB does not notice when this server dies halfway, and would keep the rows locked for hours.
  // With this limit it gives up after 30 idle seconds. Plain MySQL skips the part between /*M! and */.
  const start = client.$transaction.bind(client) as (work: unknown, options?: object) => Promise<unknown>;
  const limited = (work: unknown, options?: object) => typeof work !== "function" ? start(work, options) : start(async (tx: Tx) => {
    await tx.$executeRaw`SET @onyx = 1 /*M! , SESSION idle_transaction_timeout = 30 */`;
    return work(tx);
  }, options);
  return Object.assign(client, { $transaction: limited }) as PrismaClient;
}

export const prisma = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];
