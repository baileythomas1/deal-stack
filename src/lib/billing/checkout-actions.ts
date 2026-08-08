"use server";

import { redirect } from "next/navigation";
import { stripe } from "./stripe-client";
import { getOrCreateUser } from "@/lib/get-or-create-user";
import { PRO_MONTHLY_PRICE_ID } from "./constants";

export interface BillingActionResult {
  ok: boolean;
  error?: string;
}

/**
 * Starts a Stripe Checkout Session for the Pro subscription. Per
 * `stripe:stripe-best-practices`: Checkout Sessions in `mode: "subscription"`
 * (never a raw PaymentIntent/manual renewal loop), `payment_method_types`
 * omitted entirely so Stripe determines eligible methods dynamically.
 *
 * `redirect()` throws a special signal Next's Server Actions runtime
 * interprets on its own — it must stay OUTSIDE any try/catch, or the throw
 * gets swallowed as a generic error instead of performing the redirect.
 */
export async function createProCheckoutSession(): Promise<BillingActionResult> {
  const user = await getOrCreateUser();
  if (!user) return { ok: false, error: "You must be signed in." };
  if (user.subscriptionTier !== "FREE") return { ok: false, error: "You already have an active plan." };

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!baseUrl) return { ok: false, error: "App URL is not configured." };

  let checkoutUrl: string | null;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: PRO_MONTHLY_PRICE_ID, quantity: 1 }],
      client_reference_id: user.id,
      ...(user.stripeCustomerId ? { customer: user.stripeCustomerId } : { customer_email: user.email }),
      success_url: `${baseUrl}/billing?checkout=success`,
      cancel_url: `${baseUrl}/billing?checkout=cancelled`,
    });
    checkoutUrl = session.url;
  } catch {
    return { ok: false, error: "Could not start checkout. Please try again." };
  }

  if (!checkoutUrl) return { ok: false, error: "Could not start checkout. Please try again." };
  redirect(checkoutUrl);
}

/** Stripe-hosted self-serve subscription management (cancel, update payment method) — recommended over building custom cancellation UI. */
export async function createBillingPortalSession(): Promise<BillingActionResult> {
  const user = await getOrCreateUser();
  if (!user) return { ok: false, error: "You must be signed in." };
  if (!user.stripeCustomerId) return { ok: false, error: "No billing account found for your plan." };

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!baseUrl) return { ok: false, error: "App URL is not configured." };

  let portalUrl: string;
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${baseUrl}/billing`,
    });
    portalUrl = session.url;
  } catch {
    return { ok: false, error: "Could not open billing portal. Please try again." };
  }

  redirect(portalUrl);
}
