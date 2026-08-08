import "server-only";
import { prisma } from "@/lib/prisma";
import { stripe } from "./stripe-client";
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

/**
 * Recomputes tier from Stripe's CURRENT subscription state — fetched fresh
 * here via `retrieve`, never read off the webhook event's own payload.
 * Stripe doesn't guarantee delivery order, so a stale "active" event can be
 * redelivered after a newer cancellation has already downgraded the user;
 * trusting that stale payload would incorrectly re-upgrade them. A fresh
 * `retrieve()` always reflects Stripe's actual current state regardless of
 * which event triggered the call, so even an out-of-order delivery
 * resolves to the truth. Same pattern `linkCustomerToUser` already relies
 * on (there, the retrieve happens in the webhook route before calling it).
 */
export async function syncSubscriptionForCustomer(customerId: string, subscriptionId: string): Promise<void> {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: { subscriptionTier: resolveSubscriptionTier(subscription.status), stripeSubscriptionId: subscription.id },
  });
}

/**
 * Subscription deleted — re-verifies via the same fresh-retrieve pattern as
 * `syncSubscriptionForCustomer` (a canceled subscription remains
 * retrievable, so this reliably reports `status: "canceled"`), then
 * unconditionally clears `stripeSubscriptionId` regardless of the
 * retrieved status, keeping `stripeCustomerId` so a future resubscribe
 * reuses the same Stripe customer rather than pointing at a dead
 * subscription id.
 */
export async function clearSubscriptionForCustomer(customerId: string, subscriptionId: string): Promise<void> {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  await prisma.user.updateMany({
    where: { stripeCustomerId: customerId },
    data: { subscriptionTier: resolveSubscriptionTier(subscription.status), stripeSubscriptionId: null },
  });
}
