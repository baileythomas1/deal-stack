import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Prisma 7's runtime client requires a driver adapter with a plain Postgres
// connection string. Local `prisma dev` exposes a `prisma+postgres://` proxy
// URL instead — its `api_key` embeds the real connection string. A real
// deployment's DATABASE_URL is already a plain postgres:// string.
function resolveConnectionString(): string {
  const url = process.env.DATABASE_URL!;
  if (!url.startsWith("prisma+postgres://")) return url;

  const apiKey = new URL(url).searchParams.get("api_key");
  if (!apiKey) throw new Error("DATABASE_URL is missing its api_key");
  const { databaseUrl } = JSON.parse(Buffer.from(apiKey, "base64").toString());
  return databaseUrl as string;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  const adapter = new PrismaPg({ connectionString: resolveConnectionString() });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
