import Link from "next/link";
import type { ActivityItem } from "@/lib/dashboard/activity";
import { formatDate } from "@/lib/format";

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <section className="rounded-lg border border-navy-200 bg-white p-5">
      <h2 className="font-display text-lg font-semibold text-navy-950">Activity</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-navy-500">No activity yet.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={item.href} className="flex items-baseline justify-between gap-3 rounded-md px-2 py-1 text-sm hover:bg-navy-50">
                <span className="text-navy-950">{item.message}</span>
                <span className="shrink-0 whitespace-nowrap text-xs text-navy-500">{formatDate(item.timestamp)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
