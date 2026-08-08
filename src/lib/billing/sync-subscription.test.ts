import { beforeEach, describe, expect, it, vi } from "vitest";

interface FakeUser {
  id: string;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  subscriptionTier: string;
}

/**
 * `vi.hoisted` because `vi.mock` factories below are hoisted above this
 * file's own imports — they need to close over this shared, mutable state
 * without a "used before initialization" error.
 */
const { users, retrieveMock } = vi.hoisted(() => ({
  users: new Map<string, FakeUser>(),
  retrieveMock: vi.fn(),
}));

// sync-subscription.ts imports "server-only", which throws outside a Next.js
// RSC context (i.e. under vitest) — stub it so the real module under test loads.
vi.mock("server-only", () => ({}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      updateMany: vi.fn(async ({ where, data }: { where: { stripeCustomerId: string }; data: Partial<FakeUser> }) => {
        let count = 0;
        for (const user of users.values()) {
          if (user.stripeCustomerId === where.stripeCustomerId) {
            Object.assign(user, data);
            count++;
          }
        }
        return { count };
      }),
    },
  },
}));

vi.mock("./stripe-client", () => ({
  stripe: { subscriptions: { retrieve: retrieveMock } },
}));

const { syncSubscriptionForCustomer, clearSubscriptionForCustomer } = await import("./sync-subscription");

describe("syncSubscriptionForCustomer / clearSubscriptionForCustomer", () => {
  beforeEach(() => {
    users.clear();
    retrieveMock.mockReset();
    users.set("user-1", { id: "user-1", stripeCustomerId: "cus_123", stripeSubscriptionId: "sub_123", subscriptionTier: "PRO" });
  });

  it("keeps the user downgraded when a stale 'active' event is redelivered after a newer cancellation", async () => {
    // Newer event processed first: subscription.deleted. A fresh retrieve confirms "canceled".
    retrieveMock.mockResolvedValueOnce({ id: "sub_123", status: "canceled" });
    await clearSubscriptionForCustomer("cus_123", "sub_123");
    expect(users.get("user-1")?.subscriptionTier).toBe("FREE");

    // A stale "active" event for the SAME subscription is redelivered afterward. Its own
    // embedded payload would say "active", but the handler never reads that payload — it
    // retrieves fresh, which still (correctly) reports "canceled" since the subscription
    // really is gone. The user must NOT be re-upgraded.
    retrieveMock.mockResolvedValueOnce({ id: "sub_123", status: "canceled" });
    await syncSubscriptionForCustomer("cus_123", "sub_123");

    expect(users.get("user-1")?.subscriptionTier).toBe("FREE");
    expect(retrieveMock).toHaveBeenCalledTimes(2);
    expect(retrieveMock).toHaveBeenNthCalledWith(1, "sub_123");
    expect(retrieveMock).toHaveBeenNthCalledWith(2, "sub_123");
  });

  it("upgrades to PRO when the fresh retrieve reports an active subscription", async () => {
    users.set("user-1", { id: "user-1", stripeCustomerId: "cus_123", stripeSubscriptionId: null, subscriptionTier: "FREE" });
    retrieveMock.mockResolvedValueOnce({ id: "sub_456", status: "active" });

    await syncSubscriptionForCustomer("cus_123", "sub_456");

    expect(users.get("user-1")?.subscriptionTier).toBe("PRO");
    expect(users.get("user-1")?.stripeSubscriptionId).toBe("sub_456");
  });

  it("clearSubscriptionForCustomer always nulls stripeSubscriptionId, keeping stripeCustomerId for a future resubscribe", async () => {
    retrieveMock.mockResolvedValueOnce({ id: "sub_123", status: "canceled" });
    await clearSubscriptionForCustomer("cus_123", "sub_123");

    expect(users.get("user-1")?.stripeSubscriptionId).toBeNull();
    expect(users.get("user-1")?.stripeCustomerId).toBe("cus_123");
    expect(users.get("user-1")?.subscriptionTier).toBe("FREE");
  });
});
