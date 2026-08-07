import { calculateDSCR, getDscrRating, nextEligibleRentIncreaseDate } from "@/lib/calc";
import { computeMortgageStatus } from "@/components/property-workspace/mortgage-status";
import { computeAnnualFinancials, computePropertyCashFlow } from "./aggregate";
import type { DashboardPropertyViewModel } from "./get-dashboard-data";

export type AlertSeverity = "info" | "warning";

export type AlertKind =
  | "mortgage_past_maturity"
  | "rent_payment_late"
  | "rent_payment_unpaid"
  | "negative_cash_flow"
  | "dscr_red"
  | "mortgage_renewal_upcoming"
  | "vacant_unit"
  | "lease_ending_soon"
  | "rent_increase_eligible";

export interface DashboardAlert {
  id: string;
  kind: AlertKind;
  severity: AlertSeverity;
  propertyId: string;
  propertyAddress: string;
  message: string;
  href: string;
  /** Ordering tier — lower shows first. */
  priority: number;
  /** Tie-break within a tier (e.g. days to renewal/lease-end) — lower (more urgent) shows first. */
  urgencyDays?: number;
}

const MORTGAGE_RENEWAL_WINDOW_DAYS = 90;
const LEASE_ENDING_WINDOW_DAYS = 60;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / MS_PER_DAY);
}

/**
 * Rules engine — every alert is derived from real, current DB state (no
 * fabricated text). Priority tiers (0 = most urgent):
 *   0 mortgage past maturity          5 mortgage renewal upcoming (<=90d)
 *   1 rent payment LATE               6 vacant unit
 *   2 rent payment UNPAID             7 lease ending soon (<=60d)
 *   3 negative projected cash flow    8 rent increase eligible (info, not a warning)
 *   4 DSCR rated "red"
 *
 * LATE ranks above UNPAID: `unit-card.tsx`'s existing `PAYMENT_STATUS_STYLES`
 * already treats LATE as the more severe state (solid warning fill vs.
 * UNPAID's softer outline) — UNPAID is also the default a brand-new lease
 * starts in, so on its own it can just mean "not recorded yet this cycle,"
 * not necessarily overdue.
 */
export function computeAlertsForProperty(property: DashboardPropertyViewModel, asOf: Date = new Date()): DashboardAlert[] {
  const alerts: DashboardAlert[] = [];
  const { id: propertyId, address: propertyAddress } = property;

  if (property.currentMortgage) {
    const status = computeMortgageStatus(property.currentMortgage, asOf);
    if (status.isPastMaturity) {
      alerts.push({
        id: `mortgage-past-maturity-${property.currentMortgage.id}`,
        kind: "mortgage_past_maturity",
        severity: "warning",
        propertyId,
        propertyAddress,
        message: `Mortgage term at ${propertyAddress} is past its renewal date — renew or refinance.`,
        href: `/properties/${propertyId}/mortgage`,
        priority: 0,
      });
    } else {
      const daysToRenewal = daysBetween(asOf, status.renewalDate);
      if (daysToRenewal <= MORTGAGE_RENEWAL_WINDOW_DAYS) {
        alerts.push({
          id: `mortgage-renewal-upcoming-${property.currentMortgage.id}`,
          kind: "mortgage_renewal_upcoming",
          severity: "warning",
          propertyId,
          propertyAddress,
          message: `Mortgage at ${propertyAddress} renews in ${daysToRenewal} day${daysToRenewal === 1 ? "" : "s"}.`,
          href: `/properties/${propertyId}/mortgage`,
          priority: 5,
          urgencyDays: daysToRenewal,
        });
      }
    }

    const financials = computeAnnualFinancials(property);
    if (financials) {
      const dscr = calculateDSCR(financials.noi, financials.annualDebtService);
      if (getDscrRating(dscr) === "red") {
        alerts.push({
          id: `dscr-red-${property.currentMortgage.id}`,
          kind: "dscr_red",
          severity: "warning",
          propertyId,
          propertyAddress,
          message: `${propertyAddress}'s debt service coverage ratio (${dscr.toFixed(2)}×) is below the safe threshold.`,
          href: `/properties/${propertyId}/mortgage`,
          priority: 4,
        });
      }
    }
  }

  const cashFlow = computePropertyCashFlow(property);
  if (cashFlow !== null && cashFlow < 0) {
    alerts.push({
      id: `negative-cash-flow-${propertyId}`,
      kind: "negative_cash_flow",
      severity: "warning",
      propertyId,
      propertyAddress,
      message: `Projected cash flow at ${propertyAddress} is negative.`,
      href: `/properties/${propertyId}`,
      priority: 3,
    });
  }

  for (const unit of property.units) {
    if (!unit.activeLease) {
      alerts.push({
        id: `vacant-unit-${unit.id}`,
        kind: "vacant_unit",
        severity: "warning",
        propertyId,
        propertyAddress,
        message: `${unit.label} at ${propertyAddress} has no active lease.`,
        href: `/properties/${propertyId}/rent-roll`,
        priority: 6,
      });
      continue;
    }

    const lease = unit.activeLease;

    if (lease.paymentStatus === "LATE") {
      alerts.push({
        id: `rent-payment-late-${lease.id}`,
        kind: "rent_payment_late",
        severity: "warning",
        propertyId,
        propertyAddress,
        message: `Rent is LATE for ${lease.tenantName} in ${unit.label} at ${propertyAddress}.`,
        href: `/properties/${propertyId}/rent-roll`,
        priority: 1,
      });
    } else if (lease.paymentStatus === "UNPAID") {
      alerts.push({
        id: `rent-payment-unpaid-${lease.id}`,
        kind: "rent_payment_unpaid",
        severity: "warning",
        propertyId,
        propertyAddress,
        message: `Rent is UNPAID for ${lease.tenantName} in ${unit.label} at ${propertyAddress}.`,
        href: `/properties/${propertyId}/rent-roll`,
        priority: 2,
      });
    }

    if (lease.endDate) {
      const daysToEnd = daysBetween(asOf, lease.endDate);
      if (daysToEnd >= 0 && daysToEnd <= LEASE_ENDING_WINDOW_DAYS) {
        alerts.push({
          id: `lease-ending-soon-${lease.id}`,
          kind: "lease_ending_soon",
          severity: "warning",
          propertyId,
          propertyAddress,
          message: `${lease.tenantName}'s lease in ${unit.label} at ${propertyAddress} ends in ${daysToEnd} day${daysToEnd === 1 ? "" : "s"}.`,
          href: `/properties/${propertyId}/rent-roll`,
          priority: 7,
          urgencyDays: daysToEnd,
        });
      }
    }

    const nextEligible = nextEligibleRentIncreaseDate(lease.lastRentIncreaseDate ?? lease.startDate);
    if (nextEligible.getTime() <= asOf.getTime()) {
      alerts.push({
        id: `rent-increase-eligible-${lease.id}`,
        kind: "rent_increase_eligible",
        severity: "info",
        propertyId,
        propertyAddress,
        message: `${unit.label} at ${propertyAddress} is eligible for its next rent increase.`,
        href: `/properties/${propertyId}/rent-roll`,
        priority: 8,
      });
    }
  }

  return alerts;
}

export function computeDashboardAlerts(properties: DashboardPropertyViewModel[], asOf: Date = new Date()): DashboardAlert[] {
  return properties
    .flatMap((property) => computeAlertsForProperty(property, asOf))
    .sort((a, b) => a.priority - b.priority || (a.urgencyDays ?? 0) - (b.urgencyDays ?? 0) || a.propertyAddress.localeCompare(b.propertyAddress));
}
