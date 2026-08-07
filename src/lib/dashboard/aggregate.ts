import {
  calculateAnnualDebtService,
  calculateCashFlow,
  calculateEGI,
  calculateMonthlyMortgagePayment,
  calculateNOI,
  calculateVacancyLoss,
} from "@/lib/calc";
import { computeMortgageStatus } from "@/components/property-workspace/mortgage-status";
import type { DashboardGoalViewModel, DashboardPropertyViewModel } from "./get-dashboard-data";

export interface AnnualFinancials {
  noi: number;
  annualDebtService: number;
}

/**
 * NOI + annual debt service for a property — shared by
 * `computePropertyCashFlow` and the DSCR alert rule so that math isn't
 * duplicated between `aggregate.ts` and `alerts.ts`. `null` when the
 * property has no underwriting snapshot at all (a brand-new conversion
 * with nothing entered yet).
 */
export function computeAnnualFinancials(property: DashboardPropertyViewModel): AnnualFinancials | null {
  if (property.underwrittenGrossAnnualRent === null) return null;

  const grossAnnualRent = property.underwrittenGrossAnnualRent;
  const otherAnnualIncome = property.underwrittenOtherAnnualIncome ?? 0;
  const vacancyRate = property.underwrittenVacancyRate ?? 0;
  const opexTotal = property.underwrittenOperatingExpensesTotal ?? 0;

  const vacancyLoss = calculateVacancyLoss(grossAnnualRent, vacancyRate);
  const egi = calculateEGI(grossAnnualRent, otherAnnualIncome, vacancyLoss);
  const noi = calculateNOI(egi, opexTotal);

  const annualDebtService = property.currentMortgage
    ? calculateAnnualDebtService(
        calculateMonthlyMortgagePayment(
          property.currentMortgage.principal,
          property.currentMortgage.interestRate,
          property.currentMortgage.amortizationMonths
        )
      )
    : 0;

  return { noi, annualDebtService };
}

/**
 * Projected monthly cash flow — same computation as the Overview tab's
 * `cashFlow` variable, divided by 12. This is the underwriting-snapshot
 * projection, NOT adjusted for live Rent Roll state (vacancies, unpaid
 * rent this cycle) — callers must label it "Projected", never plot a `null`
 * as $0.
 */
export function computePropertyCashFlow(property: DashboardPropertyViewModel): number | null {
  const financials = computeAnnualFinancials(property);
  if (!financials) return null;
  return calculateCashFlow(financials.noi, financials.annualDebtService) / 12;
}

/** `null` whenever valuation OR mortgage is unknown — matches the Overview tab exactly. */
export function computePropertyEquity(property: DashboardPropertyViewModel, asOf: Date = new Date()): number | null {
  if (property.currentValuation === null || !property.currentMortgage) return null;
  const status = computeMortgageStatus(property.currentMortgage, asOf);
  return property.currentValuation - status.outstandingBalance;
}

export interface PortfolioSummary {
  propertyCount: number;
  /** Sum of each property's declared `unitCount` (purchase-time figure). */
  totalUnitCount: number;
  /** Count of actual `Unit` rows tracked via Rent Roll — may be less than `totalUnitCount`. */
  unitsTrackedCount: number;
  occupiedUnitCount: number;
  vacantUnitCount: number;
  /** Projected monthly cash flow, summed only over properties with underwriting data. */
  totalMonthlyCashFlow: number;
  propertiesWithCashFlowDataCount: number;
  propertiesMissingCashFlowDataCount: number;
  totalEquity: number;
  propertiesWithEquityDataCount: number;
  propertiesMissingEquityDataCount: number;
}

export function computePortfolioSummary(properties: DashboardPropertyViewModel[], asOf: Date = new Date()): PortfolioSummary {
  let totalUnitCount = 0;
  let unitsTrackedCount = 0;
  let occupiedUnitCount = 0;
  let totalMonthlyCashFlow = 0;
  let propertiesWithCashFlowDataCount = 0;
  let totalEquity = 0;
  let propertiesWithEquityDataCount = 0;

  for (const property of properties) {
    totalUnitCount += property.unitCount;
    unitsTrackedCount += property.units.length;
    occupiedUnitCount += property.units.filter((unit) => unit.activeLease !== null).length;

    const cashFlow = computePropertyCashFlow(property);
    if (cashFlow !== null) {
      totalMonthlyCashFlow += cashFlow;
      propertiesWithCashFlowDataCount += 1;
    }

    const equity = computePropertyEquity(property, asOf);
    if (equity !== null) {
      totalEquity += equity;
      propertiesWithEquityDataCount += 1;
    }
  }

  return {
    propertyCount: properties.length,
    totalUnitCount,
    unitsTrackedCount,
    occupiedUnitCount,
    vacantUnitCount: unitsTrackedCount - occupiedUnitCount,
    totalMonthlyCashFlow,
    propertiesWithCashFlowDataCount,
    propertiesMissingCashFlowDataCount: properties.length - propertiesWithCashFlowDataCount,
    totalEquity,
    propertiesWithEquityDataCount,
    propertiesMissingEquityDataCount: properties.length - propertiesWithEquityDataCount,
  };
}

export type GoalMetricKey = "TOTAL_MONTHLY_CASH_FLOW" | "TOTAL_EQUITY" | "PROPERTY_COUNT";

export interface GoalProgress {
  metric: GoalMetricKey;
  currentValue: number;
  targetValue: number;
  /** Clamped to [0, 1]. */
  progressFraction: number;
  isComplete: boolean;
}

/**
 * Reuses the SAME `PortfolioSummary` the KPI strip renders — never a
 * separately-derived number, so the goal progress bar can't drift out of
 * sync with the Portfolio Summary tiles.
 */
export function computeGoalProgress(goal: DashboardGoalViewModel, summary: PortfolioSummary): GoalProgress {
  const currentValue =
    goal.metric === "TOTAL_MONTHLY_CASH_FLOW"
      ? summary.totalMonthlyCashFlow
      : goal.metric === "TOTAL_EQUITY"
        ? summary.totalEquity
        : summary.propertyCount;

  const progressFraction =
    goal.targetValue <= 0 ? (currentValue >= goal.targetValue ? 1 : 0) : Math.min(1, Math.max(0, currentValue / goal.targetValue));

  return {
    metric: goal.metric,
    currentValue,
    targetValue: goal.targetValue,
    progressFraction,
    isComplete: currentValue >= goal.targetValue,
  };
}

export interface CashFlowChartDatum {
  propertyId: string;
  address: string;
  /** `null` = no underwriting data — must render as "No data", never plotted as $0. */
  monthlyCashFlow: number | null;
}

export function computeCashFlowChartData(properties: DashboardPropertyViewModel[]): CashFlowChartDatum[] {
  return properties.map((property) => ({
    propertyId: property.id,
    address: property.address,
    monthlyCashFlow: computePropertyCashFlow(property),
  }));
}
