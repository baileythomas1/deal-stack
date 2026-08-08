import { NextResponse } from "next/server";
import { headers } from "next/headers";
import type Stripe from "stripe";
import { stripe } from "@/lib/billing/stripe-client";
import {
  resolveUserIdForCheckoutSession,
  linkCustomerToUser,
  syncSubscriptionForCustomer,
  clearSubscriptionForCustomer,
} from "@/lib/billing/sync-subscription";

export const runtime = "nodejs"; // stripe.webhooks.constructEvent needs Node crypto, not edge

export async function POST(req: Request) {
  const body = await req.text();
  const signature = (await headers()).get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Missing signature or webhook secret." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
      const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
      if (!customerId || !subscriptionId) break;

      const userId = await resolveUserIdForCheckoutSession(session);
      if (!userId) break; // can't safely link — nothing we can do without a matching user

      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      await linkCustomerToUser(userId, customerId, subscription);
      break;
    }

    case "customer.subscription.updated": {
      // Only the customer/subscription IDs are trusted from the payload — the status itself
      // is re-fetched fresh inside syncSubscriptionForCustomer (see its doc comment for why).
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
      await syncSubscriptionForCustomer(customerId, subscription.id);
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
      await clearSubscriptionForCustomer(customerId, subscription.id);
      break;
    }

    default:
      break; // intentionally unhandled — e.g. checkout.session.expired needs no action since nothing was written yet
  }

  return NextResponse.json({ received: true });
}
