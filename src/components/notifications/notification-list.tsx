"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/notifications/actions";

export interface NotificationItem {
  id: string;
  severity: string;
  message: string;
  href: string;
  read: boolean;
}

export function NotificationList({ notifications }: { notifications: NotificationItem[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const hasUnread = notifications.some((notification) => !notification.read);

  function handleMarkRead(id: string) {
    startTransition(async () => {
      await markNotificationRead(id);
      router.refresh();
    });
  }

  function handleMarkAllRead() {
    startTransition(async () => {
      await markAllNotificationsRead();
      router.refresh();
    });
  }

  return (
    <section className="rounded-lg border border-navy-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-navy-950">Notifications</h2>
        {hasUnread && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={isPending}
            className="text-xs font-medium text-navy-500 hover:text-gold-700 disabled:opacity-50"
          >
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="mt-3 text-sm text-navy-500">No notifications — everything looks on track.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {notifications.map((notification) => (
            <li
              key={notification.id}
              className={`flex items-start gap-2.5 rounded-md border border-navy-200 px-3 py-2 text-sm ${notification.read ? "opacity-60" : ""}`}
            >
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.severity === "warning" ? "bg-warning-600" : "bg-navy-500"}`}
                aria-hidden="true"
              />
              <Link href={notification.href} className="flex-1 hover:text-gold-700">
                <span
                  className={
                    notification.read
                      ? "text-navy-500"
                      : notification.severity === "warning"
                        ? "text-navy-950"
                        : "text-navy-700"
                  }
                >
                  {notification.message}
                </span>
              </Link>
              {!notification.read && (
                <button
                  type="button"
                  onClick={() => handleMarkRead(notification.id)}
                  disabled={isPending}
                  className="shrink-0 text-xs font-medium text-navy-500 hover:text-gold-700 disabled:opacity-50"
                >
                  Mark read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
