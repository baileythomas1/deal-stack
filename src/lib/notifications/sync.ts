import "server-only";
import { prisma } from "@/lib/prisma";
import type { DashboardAlert } from "@/lib/dashboard/alerts";

/**
 * Persists the currently-active alert set as `Notification` rows, keyed by
 * each alert's own deterministic `id` as `sourceKey` — the sole reason this
 * table exists is to carry `read` state across recomputation, so `read` is
 * never touched on an existing row's update. Alerts no longer present (the
 * underlying condition resolved) are hard-deleted, mirroring how the
 * dashboard's Alerts panel already just stops showing a resolved alert.
 */
export async function syncNotificationsForUser(userId: string, alerts: DashboardAlert[]): Promise<void> {
  await Promise.all(
    alerts.map((alert) =>
      prisma.notification.upsert({
        where: { userId_sourceKey: { userId, sourceKey: alert.id } },
        create: {
          userId,
          sourceKey: alert.id,
          kind: alert.kind,
          severity: alert.severity,
          message: alert.message,
          href: alert.href,
          propertyId: alert.propertyId,
        },
        update: {
          kind: alert.kind,
          severity: alert.severity,
          message: alert.message,
          href: alert.href,
          propertyId: alert.propertyId,
        },
      })
    )
  );

  await prisma.notification.deleteMany({
    where: { userId, sourceKey: { notIn: alerts.map((alert) => alert.id) } },
  });
}
