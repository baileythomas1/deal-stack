import { getOrCreateUser } from "@/lib/get-or-create-user";
import { getDashboardDataForCurrentUser } from "@/lib/dashboard/get-dashboard-data";
import { computeDashboardAlerts } from "@/lib/dashboard/alerts";
import { syncNotificationsForUser } from "@/lib/notifications/sync";
import { prisma } from "@/lib/prisma";
import { NotificationList } from "@/components/notifications/notification-list";

export default async function NotificationsPage() {
  const user = await getOrCreateUser();
  const data = await getDashboardDataForCurrentUser();

  if (user && data) {
    await syncNotificationsForUser(user.id, computeDashboardAlerts(data.properties));
  }

  const notifications = user
    ? await prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: [{ read: "asc" }, { createdAt: "desc" }],
      })
    : [];

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <p className="font-mono text-xs uppercase tracking-widest text-navy-500">Notifications</p>
      <h1 className="font-display text-2xl font-semibold text-navy-950">Alert feed</h1>
      <p className="mt-1 text-sm text-navy-500">
        Real-time alerts from your portfolio — mortgage renewals, overdue rent, and more.
      </p>

      <div className="mt-6">
        <NotificationList notifications={notifications} />
      </div>
    </div>
  );
}
