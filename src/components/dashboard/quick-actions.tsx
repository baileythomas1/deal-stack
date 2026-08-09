import Link from "next/link";
import type { DashboardPropertyViewModel } from "@/lib/dashboard/get-dashboard-data";

/**
 * Global shortcuts only — with multiple properties, per-property navigation
 * is handled by the "Your Properties" list instead of guessing which one
 * belongs here.
 */
export function QuickActions({ properties }: { properties: DashboardPropertyViewModel[] }) {
  const onlyProperty = properties.length === 1 ? properties[0] : null;

  return (
    <section className="rounded-lg border border-navy-200 bg-white p-5">
      <h2 className="font-display text-lg font-semibold text-navy-950">Quick Actions</h2>
      <div className="mt-3 flex flex-col gap-2">
        <Link
          href="/analyzer"
          className="rounded-md bg-gold-500 px-4 py-2 text-center text-sm font-semibold text-navy-950 hover:bg-gold-600"
        >
          Analyze a new property
        </Link>
        {onlyProperty && (
          <>
            <Link
              href={`/properties/${onlyProperty.id}/rent-roll`}
              className="rounded-md border border-navy-200 px-4 py-2 text-center text-sm font-medium text-navy-700 hover:border-gold-500 hover:text-gold-700"
            >
              Manage Rent Roll — {onlyProperty.address}
            </Link>
            <Link
              href={`/properties/${onlyProperty.id}/mortgage`}
              className="rounded-md border border-navy-200 px-4 py-2 text-center text-sm font-medium text-navy-700 hover:border-gold-500 hover:text-gold-700"
            >
              View Mortgage — {onlyProperty.address}
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
