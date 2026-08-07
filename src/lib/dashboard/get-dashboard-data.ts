import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/get-or-create-user";
import { getOrCreateDefaultPortfolio } from "@/lib/properties/get-or-create-portfolio";
import type { GoalMetric, LeaseStatus, PropertyType, RateType, RentPaymentStatus } from "@/generated/prisma/enums";

/**
 * Dashboard-local view models — deliberately not reused from
 * `get-property.ts`/`get-rent-roll.ts` (those already each define their own
 * private shapes for their own tabs). This module's shapes genuinely
 * diverge: the Activity Feed needs `createdAt`/`updatedAt` on
 * mortgages/units/leases, and *all* leases per unit (not just the active
 * one), neither of which the existing view models carry.
 */
export interface DashboardMortgageViewModel {
  id: string;
  lender: string | null;
  principal: number;
  downPaymentPercent: number | null;
  isCmhcInsured: boolean;
  cmhcPremium: number | null;
  cmhcPremiumFinanced: boolean;
  interestRate: number;
  rateType: RateType;
  amortizationMonths: number;
  termMonths: number;
  startDate: Date;
  createdAt: Date;
}

export interface DashboardLeaseViewModel {
  id: string;
  tenantName: string;
  startDate: Date;
  endDate: Date | null;
  rentAmount: number;
  status: LeaseStatus;
  paymentStatus: RentPaymentStatus;
  lastRentIncreaseDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DashboardUnitViewModel {
  id: string;
  label: string;
  createdAt: Date;
  activeLease: DashboardLeaseViewModel | null;
  /** ALL leases (active + ended) — the Activity Feed needs ended ones too, not just the current one. */
  leases: DashboardLeaseViewModel[];
}

export interface DashboardPropertyViewModel {
  id: string;
  address: string;
  propertyType: PropertyType;
  unitCount: number;
  createdAt: Date;
  currentValuation: number | null;
  underwrittenGrossAnnualRent: number | null;
  underwrittenOtherAnnualIncome: number | null;
  underwrittenVacancyRate: number | null;
  underwrittenOperatingExpensesTotal: number | null;
  currentMortgage: DashboardMortgageViewModel | null;
  units: DashboardUnitViewModel[];
}

export interface DashboardGoalViewModel {
  id: string;
  metric: GoalMetric;
  targetValue: number;
  targetDate: Date | null;
  label: string | null;
}

export interface DashboardDataViewModel {
  properties: DashboardPropertyViewModel[];
  goal: DashboardGoalViewModel | null;
  defaultPortfolioId: string;
}

function toNumberOrNull(value: { toNumber(): number } | null): number | null {
  return value === null ? null : value.toNumber();
}

function mapLease(lease: {
  id: string;
  startDate: Date;
  endDate: Date | null;
  rentAmount: { toNumber(): number };
  status: LeaseStatus;
  paymentStatus: RentPaymentStatus;
  lastRentIncreaseDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
  tenant: { name: string };
}): DashboardLeaseViewModel {
  return {
    id: lease.id,
    tenantName: lease.tenant.name,
    startDate: lease.startDate,
    endDate: lease.endDate,
    rentAmount: lease.rentAmount.toNumber(),
    status: lease.status,
    paymentStatus: lease.paymentStatus,
    lastRentIncreaseDate: lease.lastRentIncreaseDate,
    createdAt: lease.createdAt,
    updatedAt: lease.updatedAt,
  };
}

/**
 * Fetches every property (with its current mortgage, units, and all
 * leases/tenants) plus the portfolio's goal for the signed-in user — two
 * queries total, run in parallel, regardless of how many properties exist
 * (no per-property N+1 loop).
 */
export const getDashboardDataForCurrentUser = cache(async (): Promise<DashboardDataViewModel | null> => {
  const user = await getOrCreateUser();
  if (!user) return null;

  const portfolio = await getOrCreateDefaultPortfolio(user.id);

  const [properties, goal] = await Promise.all([
    prisma.property.findMany({
      where: { portfolio: { userId: user.id } },
      orderBy: { createdAt: "asc" },
      include: {
        mortgages: { orderBy: { startDate: "desc" }, take: 1 },
        units: {
          orderBy: { createdAt: "asc" },
          include: { leases: { include: { tenant: true }, orderBy: { startDate: "desc" } } },
        },
      },
    }),
    prisma.goal.findFirst({ where: { portfolioId: portfolio.id } }),
  ]);

  return {
    properties: properties.map((property) => {
      const mortgage = property.mortgages[0] ?? null;

      return {
        id: property.id,
        address: property.address,
        propertyType: property.propertyType,
        unitCount: property.unitCount,
        createdAt: property.createdAt,
        currentValuation: toNumberOrNull(property.currentValuation),
        underwrittenGrossAnnualRent: toNumberOrNull(property.underwrittenGrossAnnualRent),
        underwrittenOtherAnnualIncome: toNumberOrNull(property.underwrittenOtherAnnualIncome),
        underwrittenVacancyRate: toNumberOrNull(property.underwrittenVacancyRate),
        underwrittenOperatingExpensesTotal: toNumberOrNull(property.underwrittenOperatingExpensesTotal),
        currentMortgage: mortgage
          ? {
              id: mortgage.id,
              lender: mortgage.lender,
              principal: mortgage.principal.toNumber(),
              downPaymentPercent: toNumberOrNull(mortgage.downPaymentPercent),
              isCmhcInsured: mortgage.isCmhcInsured,
              cmhcPremium: toNumberOrNull(mortgage.cmhcPremium),
              cmhcPremiumFinanced: mortgage.cmhcPremiumFinanced,
              interestRate: mortgage.interestRate.toNumber() / 100,
              rateType: mortgage.rateType,
              amortizationMonths: mortgage.amortizationMonths,
              termMonths: mortgage.termMonths,
              startDate: mortgage.startDate,
              createdAt: mortgage.createdAt,
            }
          : null,
        units: property.units.map((unit) => {
          const leases = unit.leases.map(mapLease);
          return {
            id: unit.id,
            label: unit.label,
            createdAt: unit.createdAt,
            activeLease: leases.find((lease) => lease.status === "ACTIVE") ?? null,
            leases,
          };
        }),
      };
    }),
    goal: goal
      ? {
          id: goal.id,
          metric: goal.metric,
          targetValue: goal.targetValue.toNumber(),
          targetDate: goal.targetDate,
          label: goal.label,
        }
      : null,
    defaultPortfolioId: portfolio.id,
  };
});
