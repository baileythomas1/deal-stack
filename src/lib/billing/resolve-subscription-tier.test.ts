import { describe, expect, it } from "vitest";
import { resolveSubscriptionTier } from "./resolve-subscription-tier";
import type Stripe from "stripe";

describe("resolveSubscriptionTier", () => {
  it.each<[Stripe.Subscription.Status, "PRO" | "FREE"]>([
    ["active", "PRO"],
    ["trialing", "PRO"],
    ["past_due", "FREE"],
    ["unpaid", "FREE"],
    ["canceled", "FREE"],
    ["incomplete", "FREE"],
    ["incomplete_expired", "FREE"],
    ["paused", "FREE"],
  ])("maps status %s to tier %s", (status, expected) => {
    expect(resolveSubscriptionTier(status)).toBe(expected);
  });

  it("defaults to FREE for any unrecognized/future status string", () => {
    expect(resolveSubscriptionTier("some_future_status" as Stripe.Subscription.Status)).toBe("FREE");
  });
});
