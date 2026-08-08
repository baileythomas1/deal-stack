import "server-only";
import { prisma } from "@/lib/prisma";
import type { SubscriptionTier } from "@/generated/prisma/enums";
import { evaluatePropertyCountGate, type PropertyCountGateResult } from "./property-count-gate";

/** Scoped across ALL of the user's portfolios, not just the default one. */
export async function checkPropertyCountGate(userId: string, subscriptionTier: SubscriptionTier): Promise<PropertyCountGateResult> {
  const currentCount = await prisma.property.count({ where: { portfolio: { userId } } });
  return evaluatePropertyCountGate(currentCount, subscriptionTier);
}
