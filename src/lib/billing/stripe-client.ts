import "server-only";
import Stripe from "stripe";

/**
 * Singleton, same `globalThis`-cached pattern as `src/lib/prisma.ts` — avoids
 * spinning up a new client on every dev-mode HMR reload.
 */
const globalForStripe = globalThis as unknown as { stripe: Stripe | undefined };

function createStripeClient(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is not set — add it to .env.local before using any billing feature.");
  }
  return new Stripe(secretKey);
}

function getStripeClient(): Stripe {
  if (!globalForStripe.stripe) globalForStripe.stripe = createStripeClient();
  return globalForStripe.stripe;
}

/**
 * Lazily initialized via a Proxy: constructing eagerly at module load would
 * throw during `next build`'s page-data collection for any route reachable
 * from this module (e.g. the webhook route) whenever `STRIPE_SECRET_KEY`
 * isn't set yet — which must not block the build before Stripe keys are
 * configured. Real construction (and the missing-key check) is deferred to
 * the first actual property access, i.e. the first real API call at
 * request time — every call site below still reads as a plain client.
 */
export const stripe: Stripe = new Proxy({} as Stripe, {
  get(_target, prop, receiver) {
    return Reflect.get(getStripeClient(), prop, receiver);
  },
});
