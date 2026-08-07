import Link from "next/link";
import { computePropertyCashFlow, computePropertyEquity } from "@/lib/dashboard/aggregate";
import type { DashboardPropertyViewModel } from "@/lib/dashboard/get-dashboard-data";
import { formatCurrency } from "@/lib/format";

export function PropertyList({ properties }: { properties: DashboardPropertyViewModel[] }) {
  return (
    <section>
      <h2 className="font-display text-lg font-semibold text-navy-950">Your Properties</h2>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {properties.map((property) => {
          const cashFlow = computePropertyCashFlow(property);
          const equity = computePropertyEquity(property);

          return (
            <Link
              key={property.id}
              href={`/properties/${property.id}`}
              className="rounded-lg border border-navy-200 bg-white p-4 transition-colors hover:border-gold-500"
            >
              <p className="font-display text-base font-semibold text-navy-950">{property.address}</p>
              <p className="text-xs text-navy-500">
                {property.unitCount} unit{property.unitCount === 1 ? "" : "s"}
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-navy-500">Projected cash flow</dt>
                  <dd className={`font-tabular font-medium ${cashFlow === null ? "text-navy-500" : cashFlow >= 0 ? "text-gold-600" : "text-warning-600"}`}>
                    {cashFlow === null ? "No underwriting data" : `${formatCurrency(cashFlow)}/mo`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-navy-500">Equity</dt>
                  <dd className="font-tabular font-medium text-navy-950">{equity === null ? "No valuation on file" : formatCurrency(equity)}</dd>
                </div>
              </dl>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
