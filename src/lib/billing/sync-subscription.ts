import "server-only";
import { prisma } from "@/lib/prisma";
import { resolveSubscriptionTier } from "./resolve-subscription-tier";
import type Stripe from "stripe";

/**
 * Resolves which User row a checkout session belongs to: our own
 * `client_reference_id` first (set on every session we create — see
 * `checkout-actions.ts`), falling back to email match defensively.
 */
export async function resolveUserIdForCheckoutSession(session: Stripe.Checkout.Session): Promise<string | null> {
  if (session.client_reference_id) {
    const user = await prisma.user.findUnique({ where: { id: session.client_reference_id }, select: { id: true } });
    if (user) return user.id;
  }
  const email = session.customer_details?.email ?? session.customer_email;
  if (email) {
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (user) return user.id;
  }
  return null;
}

/** First time we learn the Stripe customer/subscription for a user — on `checkout.session.completed`. */
export async function linkCustomerToUser(userId: string, customerId: string, subscription: Stripe.Subscription): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: {
      stripeCustomerId: customerId,
      stripeSubscriptionId: subscription.id,
      subscriptionTier: resolveSubscriptionTier(subscription.status),
    },
  });
}

/** Recomputes tier from current status on every subscription change (upgrade, downgrade, past_due, resume). */
export async function syncSubscriptionForCustomer(customerId: string, subscription: Stripe.Subscription): Promise<void> {
  await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: { subscriptionTier: resolveSubscriptionTier(subscription.status), stripeSubscriptionId: subscription.id },
  });
}

/** Subscription fully deleted — force FREE, clear the subscription id, but keep the customer id so a future resubscribe reuses it. */
export async function clearSubscriptionForCustomer(customerId: string): Promise<void> {
  await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: { subscriptionTier: "FREE", stripeSubscriptionId: null },
  });
}
