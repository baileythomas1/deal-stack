import type { SubscriptionTier } from "@/generated/prisma/enums";
import { FREE_TIER_PROPERTY_CAP } from "./constants";

export interface PropertyCountGateResult {
  allowed: boolean;
  currentCount: number;
  /** `null` = uncapped (any non-FREE tier). */
  cap: number | null;
}

/**
 * Pure — deliberately kept in its own "server-only"-free file (same split
 * as `src/lib/dashboard/aggregate.ts` vs `get-dashboard-data.ts`) so it's
 * unit-testable without a database. The DB-touching wrapper lives in
 * `./check-property-count-gate.ts`.
 */
export function evaluatePropertyCountGate(currentCount: number, subscriptionTier: SubscriptionTier): PropertyCountGateResult {
  const cap = subscriptionTier === "FREE" ? FREE_TIER_PROPERTY_CAP : null;
  return { allowed: cap === null || currentCount < cap, currentCount, cap };
}
