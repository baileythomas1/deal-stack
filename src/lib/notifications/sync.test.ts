import { beforeEach, describe, expect, it, vi } from "vitest";
import { computeAlertsForProperty } from "@/lib/dashboard/alerts";
import { makeLease, makeMortgage, makeProperty, makeUnit } from "@/lib/dashboard/test-fixtures";

interface FakeNotification {
  id: string;
  userId: string;
  sourceKey: string;
  kind: string;
  severity: string;
  message: string;
  href: string;
  propertyId: string | null;
  read: boolean;
}

/** `vi.hoisted` — the `vi.mock` factory below is hoisted above this file's own imports. */
const { rows } = vi.hoisted(() => ({ rows: new Map<string, FakeNotification>() }));

function rowKey(userId: string, sourceKey: string): string {
  return `${userId}::${sourceKey}`;
}

// sync.ts imports "server-only", which throws outside a Next.js RSC context
// (i.e. under vitest) — stub it so the real module under test loads.
vi.mock("server-only", () => ({}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    notification: {
      upsert: vi.fn(
        async ({
          where,
          create,
          update,
        }: {
          where: { userId_sourceKey: { userId: string; sourceKey: string } };
          create: Omit<FakeNotification, "id" | "read">;
          update: Partial<FakeNotification>;
        }) => {
          const key = rowKey(where.userId_sourceKey.userId, where.userId_sourceKey.sourceKey);
          const existing = rows.get(key);
          if (existing) {
            Object.assign(existing, update);
            return existing;
          }
          const row: FakeNotification = { id: key, read: false, ...create };
          rows.set(key, row);
          return row;
        }
      ),
      deleteMany: vi.fn(async ({ where }: { where: { userId: string; sourceKey: { notIn: string[] } } }) => {
        let count = 0;
        for (const [key, row] of rows.entries()) {
          if (row.userId === where.userId && !where.sourceKey.notIn.includes(row.sourceKey)) {
            rows.delete(key);
            count++;
          }
        }
        return { count };
      }),
    },
  },
}));

const { syncNotificationsForUser } = await import("./sync");

const USER_ID = "user-1";
const ASOF = new Date("2026-01-01");

function overdueRentAlerts() {
  const property = makeProperty({
    units: [
      makeUnit({
        id: "unit-1",
        activeLease: makeLease({ id: "lease-1", paymentStatus: "LATE" }),
        leases: [makeLease({ id: "lease-1", paymentStatus: "LATE" })],
      }),
    ],
  });
  return computeAlertsForProperty(property, ASOF);
}

function mortgageRenewalAlerts() {
  const property = makeProperty({
    currentMortgage: makeMortgage({ startDate: new Date("2021-04-01"), termMonths: 60, amortizationMonths: 300 }),
  });
  return computeAlertsForProperty(property, ASOF);
}

describe("syncNotificationsForUser", () => {
  beforeEach(() => {
    rows.clear();
  });

  it("persists an active alert (e.g. rent overdue) as a new, unread notification", async () => {
    const alerts = overdueRentAlerts();
    expect(alerts.some((a) => a.kind === "rent_payment_late")).toBe(true);

    await syncNotificationsForUser(USER_ID, alerts);

    const stored = [...rows.values()].find((r) => r.kind === "rent_payment_late");
    expect(stored).toMatchObject({ userId: USER_ID, read: false, kind: "rent_payment_late", severity: "warning" });
  });

  it("persists an active mortgage-renewal-upcoming alert as a new notification", async () => {
    const alerts = mortgageRenewalAlerts();
    expect(alerts.some((a) => a.kind === "mortgage_renewal_upcoming")).toBe(true);

    await syncNotificationsForUser(USER_ID, alerts);

    const stored = [...rows.values()].find((r) => r.kind === "mortgage_renewal_upcoming");
    expect(stored).toMatchObject({ userId: USER_ID, read: false, kind: "mortgage_renewal_upcoming" });
  });

  it("preserves read: true across a resync of the same still-active alert", async () => {
    const alerts = overdueRentAlerts();
    await syncNotificationsForUser(USER_ID, alerts);

    const stored = [...rows.values()].find((r) => r.kind === "rent_payment_late")!;
    stored.read = true;

    await syncNotificationsForUser(USER_ID, alerts);

    const restored = [...rows.values()].find((r) => r.kind === "rent_payment_late")!;
    expect(restored.read).toBe(true);
  });

  it("preserves read: true when the alert's content changes but its sourceKey stays the same", async () => {
    const property = makeProperty({
      currentMortgage: makeMortgage({ startDate: new Date("2021-04-01"), termMonths: 60, amortizationMonths: 300 }),
    });
    // Same mortgage → same sourceKey (`mortgage-renewal-upcoming-{mortgageId}`) at both
    // dates, but the "renews in N days" message/urgencyDays differ as asOf moves closer
    // to the (fixed) renewal date — this is the real-world case a resync must handle.
    const earlierAlerts = computeAlertsForProperty(property, new Date("2026-01-15"));
    const laterAlerts = computeAlertsForProperty(property, new Date("2026-03-15"));

    await syncNotificationsForUser(USER_ID, earlierAlerts);
    const stored = [...rows.values()].find((r) => r.kind === "mortgage_renewal_upcoming")!;
    const originalMessage = stored.message;
    stored.read = true;

    await syncNotificationsForUser(USER_ID, laterAlerts);

    const updated = [...rows.values()].find((r) => r.kind === "mortgage_renewal_upcoming")!;
    expect(updated.message).not.toBe(originalMessage);
    expect(updated.read).toBe(true);
  });

  it("deletes a notification once its alert is no longer active", async () => {
    const alerts = overdueRentAlerts();
    await syncNotificationsForUser(USER_ID, alerts);
    expect(rows.size).toBeGreaterThan(0);

    await syncNotificationsForUser(USER_ID, []);

    expect(rows.size).toBe(0);
  });

  it("only deletes stale rows for the synced user, not other users' rows", async () => {
    rows.set(rowKey("other-user", "some-alert"), {
      id: "x",
      userId: "other-user",
      sourceKey: "some-alert",
      kind: "vacant_unit",
      severity: "warning",
      message: "unrelated",
      href: "/x",
      propertyId: null,
      read: false,
    });

    await syncNotificationsForUser(USER_ID, []);

    expect(rows.has(rowKey("other-user", "some-alert"))).toBe(true);
  });
});
