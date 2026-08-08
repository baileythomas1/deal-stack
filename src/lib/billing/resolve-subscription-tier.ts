import type { SubscriptionTier } from "@/generated/prisma/enums";
import type Stripe from "stripe";

/**
 * Maps a Stripe subscription status to our SubscriptionTier. Only PRO is a
 * sellable tier in v1 (PREMIUM/ENTERPRISE exist in the enum for forward
 * compatibility but have no Stripe Price yet). Anything that isn't actively
 * paying resolves to FREE — no payment-failure grace period in v1, an
 * immediate downgrade on `past_due`/`unpaid`/etc.
 */
export function resolveSubscriptionTier(status: Stripe.Subscription.Status): SubscriptionTier {
  switch (status) {
    case "active":
    case "trialing":
      return "PRO";
    default:
      return "FREE";
  }
}
