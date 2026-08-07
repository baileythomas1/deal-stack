import Link from "next/link";
import type { DashboardAlert } from "@/lib/dashboard/alerts";

export function AlertsPanel({ alerts }: { alerts: DashboardAlert[] }) {
  return (
    <section className="rounded-lg border border-navy-200 bg-white p-5">
      <h2 className="font-display text-lg font-semibold text-navy-950">Alerts</h2>
      {alerts.length === 0 ? (
        <p className="mt-3 text-sm text-navy-500">No alerts — everything looks on track.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {alerts.map((alert) => (
            <li key={alert.id}>
              <Link
                href={alert.href}
                className="flex items-start gap-2.5 rounded-md border border-navy-200 px-3 py-2 text-sm hover:border-gold-500"
              >
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${alert.severity === "warning" ? "bg-warning-600" : "bg-navy-500"}`}
                  aria-hidden="true"
                />
                <span className={alert.severity === "warning" ? "text-navy-950" : "text-navy-700"}>{alert.message}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
