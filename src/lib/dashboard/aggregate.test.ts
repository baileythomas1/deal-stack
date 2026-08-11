import { describe, expect, it } from "vitest";
import {
  computeCashFlowChartData,
  computeGoalProgress,
  computePortfolioSummary,
  computePropertyCashFlow,
  computePropertyEquity,
} from "./aggregate";
import type { DashboardGoalViewModel } from "./get-dashboard-data";
import { makeLease, makeMortgage, makeProperty, makeUnit } from "./test-fixtures";

describe("computePropertyCashFlow", () => {
  it("returns null when there's no underwriting data at all", () => {
    expect(computePropertyCashFlow(makeProperty())).toBeNull();
  });

  it("computes monthly cash flow from underwriting + mortgage, matching the Overview tab's formula", () => {
    const property = makeProperty({
      underwrittenGrossAnnualRent: 36_000,
      underwrittenOtherAnnualIncome: 1_200,
      underwrittenVacancyRate: 0.05,
      underwrittenOperatingExpensesTotal: 10_000,
      currentMortgage: makeMortgage({ principal: 300_000, interestRate: 0.05, amortizationMonths: 300 }),
    });
    const cashFlow = computePropertyCashFlow(property);
    expect(cashFlow).not.toBeNull();
    // Sanity: EGI (36000 + 1200 - 1800 = 35400) - opex (10000) = NOI 25400,
    // minus annual debt service, divided by 12 — just assert it's a finite number
    // in a sane range rather than re-deriving the mortgage payment by hand.
    expect(cashFlow).toBeGreaterThan(-5_000);
    expect(cashFlow).toBeLessThan(2_000);
  });

  it("treats a missing mortgage as zero debt service, not null", () => {
    const property = makeProperty({
      underwrittenGrossAnnualRent: 36_000,
      underwrittenOtherAnnualIncome: 0,
      underwrittenVacancyRate: 0,
      underwrittenOperatingExpensesTotal: 6_000,
      currentMortgage: null,
    });
    expect(computePropertyCashFlow(property)).toBeCloseTo(30_000 / 12, 6);
  });

  // Regression coverage for the "editing Rent Roll doesn't affect any
  // numbers" report: once a property has real units, live lease rent must
  // drive gross rent instead of the frozen underwriting snapshot, with a
  // vacant unit (no active lease) contributing $0 rather than a vacancy-rate
  // discount on top.
  it("uses live Rent Roll rent over the underwritten snapshot once the property has units", () => {
    const leased = makeUnit({ id: "u1", activeLease: makeLease({ id: "l1", rentAmount: 1_500 }) });
    const vacant = makeUnit({ id: "u2", activeLease: null });
    const property = makeProperty({
      units: [leased, vacant],
      underwrittenGrossAnnualRent: 100_000, // stale — should be ignored once units exist
      underwrittenOtherAnnualIncome: 0,
      underwrittenVacancyRate: 0.05,
      underwrittenOperatingExpensesTotal: 0,
      currentMortgage: null,
    });

    // Live: 1,500/mo * 12 = 18,000 gross rent, $0 vacancy loss (vacant unit already $0).
    expect(computePropertyCashFlow(property)).toBeCloseTo(18_000 / 12, 6);
  });

  it("still falls back to the underwritten snapshot when the property has no units yet", () => {
    const property = makeProperty({
      units: [],
      underwrittenGrossAnnualRent: 36_000,
      underwrittenOtherAnnualIncome: 0,
      underwrittenVacancyRate: 0,
      underwrittenOperatingExpensesTotal: 0,
      currentMortgage: null,
    });
    expect(computePropertyCashFlow(property)).toBeCloseTo(36_000 / 12, 6);
  });
});

describe("computePropertyEquity", () => {
  it("is null when there's no valuation", () => {
    expect(computePropertyEquity(makeProperty({ currentMortgage: makeMortgage() }))).toBeNull();
  });

  it("is null when there's no mortgage, even with a valuation", () => {
    expect(computePropertyEquity(makeProperty({ currentValuation: 500_000 }))).toBeNull();
  });

  it("computes valuation minus outstanding balance when both are known", () => {
    const property = makeProperty({
      currentValuation: 500_000,
      currentMortgage: makeMortgage({ principal: 400_000, startDate: new Date("2020-01-01"), amortizationMonths: 300 }),
    });
    const equity = computePropertyEquity(property, new Date("2020-01-01"));
    // At the mortgage's own start date, no principal has been paid down yet.
    expect(equity).toBeCloseTo(100_000, 0);
  });
});

describe("computePortfolioSummary", () => {
  it("sums cash flow and equity only over properties that have the data, excluding the rest", () => {
    const withData = makeProperty({
      id: "p1",
      underwrittenGrossAnnualRent: 24_000,
      underwrittenOtherAnnualIncome: 0,
      underwrittenVacancyRate: 0,
      underwrittenOperatingExpensesTotal: 4_000,
      currentValuation: 300_000,
      currentMortgage: makeMortgage({ id: "m1", principal: 200_000 }),
    });
    const withoutData = makeProperty({ id: "p2" });

    const summary = computePortfolioSummary([withData, withoutData]);

    expect(summary.propertyCount).toBe(2);
    expect(summary.propertiesWithCashFlowDataCount).toBe(1);
    expect(summary.propertiesMissingCashFlowDataCount).toBe(1);
    expect(summary.propertiesWithEquityDataCount).toBe(1);
    expect(summary.propertiesMissingEquityDataCount).toBe(1);
    // Sum should equal the single property's own cash flow, not diluted by the missing one.
    expect(summary.totalMonthlyCashFlow).toBeCloseTo(computePropertyCashFlow(withData)!, 6);
  });

  it("counts declared units, tracked units, and occupied/vacant separately", () => {
    const occupied = makeUnit({ id: "u1", activeLease: makeLease({ id: "l1" }) });
    const vacant = makeUnit({ id: "u2", activeLease: null });
    const property = makeProperty({ unitCount: 3, units: [occupied, vacant] });

    const summary = computePortfolioSummary([property]);

    expect(summary.totalUnitCount).toBe(3);
    expect(summary.unitsTrackedCount).toBe(2);
    expect(summary.occupiedUnitCount).toBe(1);
    expect(summary.vacantUnitCount).toBe(1);
  });

  it("returns all-zero summary for an empty property list", () => {
    const summary = computePortfolioSummary([]);
    expect(summary).toMatchObject({
      propertyCount: 0,
      totalMonthlyCashFlow: 0,
      totalEquity: 0,
      unitsTrackedCount: 0,
      occupiedUnitCount: 0,
      vacantUnitCount: 0,
    });
  });
});

describe("computeGoalProgress", () => {
  function makeGoal(overrides: Partial<DashboardGoalViewModel> = {}): DashboardGoalViewModel {
    return { id: "goal-1", metric: "TOTAL_MONTHLY_CASH_FLOW", targetValue: 1_000, targetDate: null, label: null, ...overrides };
  }

  it("computes progress against totalMonthlyCashFlow for that metric", () => {
    const summary = computePortfolioSummary([]);
    const progress = computeGoalProgress(makeGoal({ targetValue: 1_000 }), { ...summary, totalMonthlyCashFlow: 500 });
    expect(progress.currentValue).toBe(500);
    expect(progress.progressFraction).toBeCloseTo(0.5, 6);
    expect(progress.isComplete).toBe(false);
  });

  it("computes progress against totalEquity for that metric", () => {
    const summary = computePortfolioSummary([]);
    const progress = computeGoalProgress(makeGoal({ metric: "TOTAL_EQUITY", targetValue: 200_000 }), { ...summary, totalEquity: 250_000 });
    expect(progress.currentValue).toBe(250_000);
    expect(progress.isComplete).toBe(true);
  });

  it("computes progress against propertyCount for that metric", () => {
    const summary = computePortfolioSummary([makeProperty({ id: "p1" }), makeProperty({ id: "p2" })]);
    const progress = computeGoalProgress(makeGoal({ metric: "PROPERTY_COUNT", targetValue: 5 }), summary);
    expect(progress.currentValue).toBe(2);
    expect(progress.progressFraction).toBeCloseTo(0.4, 6);
  });

  it("clamps progressFraction to [0, 1] — never negative, never over 100%", () => {
    const summary = computePortfolioSummary([]);
    const over = computeGoalProgress(makeGoal({ targetValue: 100 }), { ...summary, totalMonthlyCashFlow: 500 });
    expect(over.progressFraction).toBe(1);

    const negative = computeGoalProgress(makeGoal({ targetValue: 1_000 }), { ...summary, totalMonthlyCashFlow: -200 });
    expect(negative.progressFraction).toBe(0);
  });

  it("handles a target value <= 0 without dividing by zero", () => {
    const summary = computePortfolioSummary([]);
    const met = computeGoalProgress(makeGoal({ targetValue: 0 }), { ...summary, totalMonthlyCashFlow: 0 });
    expect(met.progressFraction).toBe(1);
    expect(met.isComplete).toBe(true);
  });
});

describe("computeCashFlowChartData", () => {
  it("maps each property to a chart datum, preserving null for missing underwriting data", () => {
    const withData = makeProperty({ id: "p1", address: "A St", underwrittenGrossAnnualRent: 12_000, underwrittenVacancyRate: 0, underwrittenOtherAnnualIncome: 0, underwrittenOperatingExpensesTotal: 0 });
    const withoutData = makeProperty({ id: "p2", address: "B St" });

    const chartData = computeCashFlowChartData([withData, withoutData]);

    expect(chartData).toEqual([
      { propertyId: "p1", address: "A St", monthlyCashFlow: computePropertyCashFlow(withData) },
      { propertyId: "p2", address: "B St", monthlyCashFlow: null },
    ]);
  });
});
