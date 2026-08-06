import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * Every Property belongs to a Portfolio, but V1 has no portfolio management
 * UI yet — users just get one default portfolio, created lazily the first
 * time they need one (e.g. converting a Deal Analyzer session into an owned
 * property).
 */
export async function getOrCreateDefaultPortfolio(userId: string) {
  const existing = await prisma.portfolio.findFirst({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });
  if (existing) return existing;

  return prisma.portfolio.create({
    data: { userId, name: "My Portfolio" },
  });
}
