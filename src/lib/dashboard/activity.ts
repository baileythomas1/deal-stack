import { formatCurrency } from "@/lib/format";
import type { DashboardPropertyViewModel } from "./get-dashboard-data";

export type ActivityKind = "property_created" | "mortgage_created" | "unit_created" | "lease_created" | "lease_ended" | "rent_increase";

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  timestamp: Date;
  message: string;
  href: string;
}

const MAX_ACTIVITY_ITEMS = 15;

/**
 * Derives an activity feed purely from timestamps that already exist on
 * Property/Mortgage/Unit/Lease rows — there's no dedicated event-log table
 * yet, so nothing here is a stored "event," just a reinterpretation of real
 * `createdAt`/`updatedAt`/`lastRentIncreaseDate` values.
 *
 * `lease.updatedAt` is used as the "lease ended" event time even though it
 * bumps on any lease mutation (payment-status toggles, rent increases) —
 * `endLease` is normally the last mutation on a lease, so this is a
 * reasonable proxy, not a bug to chase.
 */
export function computeActivityFeed(properties: DashboardPropertyViewModel[]): ActivityItem[] {
  const items: ActivityItem[] = [];

  for (const property of properties) {
    items.push({
      id: `property-created-${property.id}`,
      kind: "property_created",
      timestamp: property.createdAt,
      message: `Added property ${property.address}`,
      href: `/properties/${property.id}`,
    });

    if (property.currentMortgage) {
      const mortgage = property.currentMortgage;
      items.push({
        id: `mortgage-created-${mortgage.id}`,
        kind: "mortgage_created",
        timestamp: mortgage.createdAt,
        message: `Added mortgage from ${mortgage.lender ?? "a lender"} for ${property.address}`,
        href: `/properties/${property.id}/mortgage`,
      });
    }

    for (const unit of property.units) {
      items.push({
        id: `unit-created-${unit.id}`,
        kind: "unit_created",
        timestamp: unit.createdAt,
        message: `Added unit ${unit.label} for ${property.address}`,
        href: `/properties/${property.id}/rent-roll`,
      });

      for (const lease of unit.leases) {
        items.push({
          id: `lease-created-${lease.id}`,
          kind: "lease_created",
          timestamp: lease.createdAt,
          message: `New lease: ${lease.tenantName} in ${unit.label}, ${formatCurrency(lease.rentAmount)}/mo — ${property.address}`,
          href: `/properties/${property.id}/rent-roll`,
        });

        if (lease.status === "ENDED") {
          items.push({
            id: `lease-ended-${lease.id}`,
            kind: "lease_ended",
            timestamp: lease.updatedAt,
            message: `Lease ended: ${lease.tenantName} in ${unit.label} — ${property.address}`,
            href: `/properties/${property.id}/rent-roll`,
          });
        }

        if (lease.lastRentIncreaseDate) {
          items.push({
            id: `lease-increase-${lease.id}`,
            kind: "rent_increase",
            timestamp: lease.lastRentIncreaseDate,
            message: `Rent increased to ${formatCurrency(lease.rentAmount)} for ${lease.tenantName} in ${unit.label} — ${property.address}`,
            href: `/properties/${property.id}/rent-roll`,
          });
        }
      }
    }
  }

  return items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, MAX_ACTIVITY_ITEMS);
}
