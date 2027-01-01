import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

function normalizeConnectionString(raw: string): string {
  try {
    const url = new URL(raw);
    const sslMode = url.searchParams.get("sslmode");
    if (
      sslMode === "require" ||
      sslMode === "prefer" ||
      sslMode === "verify-ca"
    ) {
      url.searchParams.set("sslmode", "verify-full");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

function getOrCreatePool(): Pool {
  if (globalForPrisma.pgPool) {
    return globalForPrisma.pgPool;
  }

  const rawUrl = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error(
      "DATABASE_URL or DATABASE_URL_POOLED is required to initialize Prisma."
    );
  }

  const connectionString = normalizeConnectionString(rawUrl);
  const isServerless = Boolean(process.env.VERCEL);

  const pool = new Pool({
    connectionString,
    // Low pool cap prevents P2037 TooManyConnections on direct/low-limit Postgres plans
    max: isServerless ? 1 : 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 15_000,
    allowExitOnIdle: true,
  });

  // Always cache on globalThis (including production) so warm invocations reuse the pool
  globalForPrisma.pgPool = pool;
  return pool;
}

function createPrismaClient(): PrismaClient {
  const pool = getOrCreatePool();
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();
globalForPrisma.prisma = prisma;
