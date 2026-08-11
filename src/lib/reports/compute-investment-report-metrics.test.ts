import { describe, expect, it } from "vitest";
import { computeInvestmentReportMetrics } from "./compute-investment-report-metrics";
import { makeMortgage, makeProperty } from "./test-fixtures";

describe("computeInvestmentReportMetrics", () => {
  it("computes every metric when full data is present", () => {
    const property = makeProperty({
      purchasePrice: 500_000,
      currentValuation: 550_000,
      closingCostsLegal: 1_500,
      closingCostsInspection: 500,
      closingCostsAppraisal: 300,
      landTransferTax: 6_475,
      underwrittenGrossAnnualRent: 48_000,
      underwrittenOtherAnnualIncome: 1_200,
      underwrittenVacancyRate: 0.03,
      underwrittenOperatingExpensesTotal: 12_000,
      currentMortgage: makeMortgage({ principal: 400_000, interestRate: 0.05, amortizationMonths: 300, startDate: new Date("2024-01-01") }),
    });

    const metrics = computeInvestmentReportMetrics(property);

    expect(metrics.grossAnnualRent).toBe(48_000);
    expect(metrics.vacancyLoss).toBeCloseTo(1_440, 6);
    expect(metrics.egi).toBeCloseTo(47_760, 6);
    expect(metrics.noi).toBeCloseTo(35_760, 6);
    expect(metrics.capRate).toBeCloseTo(35_760 / 500_000, 6);
    expect(metrics.monthlyMortgagePayment).not.toBeNull();
    expect(metrics.annualCashFlow).not.toBeNull();
    expect(metrics.monthlyCashFlow).toBeCloseTo(metrics.annualCashFlow! / 12, 6);
    expect(metrics.downPayment).toBe(100_000);
    expect(metrics.totalCashInvested).toBeCloseTo(100_000 + 1_500 + 500 + 300 + 6_475, 6);
    expect(metrics.cashOnCashReturn).not.toBeNull();
    expect(metrics.dscr).not.toBeNull();
    expect(metrics.dscrRating).not.toBeNull();
    expect(metrics.outstandingBalance).not.toBeNull();
    expect(metrics.currentEquity).toBeCloseTo(550_000 - metrics.outstandingBalance!, 6);
  });

  it("nulls every income/expense/cap-rate field when there's no underwriting snapshot", () => {
    const property = makeProperty({ purchasePrice: 500_000, currentMortgage: makeMortgage() });
    const metrics = computeInvestmentReportMetrics(property);

    expect(metrics.grossAnnualRent).toBeNull();
    expect(metrics.vacancyLoss).toBeNull();
    expect(metrics.egi).toBeNull();
    expect(metrics.noi).toBeNull();
    expect(metrics.capRate).toBeNull();
    expect(metrics.annualCashFlow).toBeNull();
    expect(metrics.monthlyCashFlow).toBeNull();
    expect(metrics.dscr).toBeNull();
    expect(metrics.dscrRating).toBeNull();
    // Mortgage-only fields are still populated independently.
    expect(metrics.monthlyMortgagePayment).not.toBeNull();
  });

  it("nulls every financing-derived field, including DSCR, when there's no mortgage", () => {
    const property = makeProperty({
      purchasePrice: 500_000,
      underwrittenGrossAnnualRent: 48_000,
      underwrittenOtherAnnualIncome: 0,
      underwrittenVacancyRate: 0,
      underwrittenOperatingExpensesTotal: 10_000,
      currentMortgage: null,
    });
    const metrics = computeInvestmentReportMetrics(property);

    expect(metrics.noi).not.toBeNull(); // income/expense math doesn't need a mortgage
    expect(metrics.monthlyMortgagePayment).toBeNull();
    expect(metrics.annualDebtService).toBeNull();
    expect(metrics.annualCashFlow).toBeNull();
    expect(metrics.monthlyCashFlow).toBeNull();
    expect(metrics.dscr).toBeNull();
    expect(metrics.dscrRating).toBeNull();
    expect(metrics.downPayment).toBeNull();
    expect(metrics.totalCashInvested).toBeNull();
    expect(metrics.cashOnCashReturn).toBeNull();
  });

  it("nulls cap rate and down payment when there's no purchase price", () => {
    const property = makeProperty({
      purchasePrice: null,
      underwrittenGrossAnnualRent: 48_000,
      underwrittenOtherAnnualIncome: 0,
      underwrittenVacancyRate: 0,
      underwrittenOperatingExpensesTotal: 10_000,
      currentMortgage: makeMortgage(),
    });
    const metrics = computeInvestmentReportMetrics(property);

    expect(metrics.noi).not.toBeNull();
    expect(metrics.capRate).toBeNull();
    expect(metrics.downPayment).toBeNull();
    expect(metrics.totalCashInvested).toBeNull();
    expect(metrics.cashOnCashReturn).toBeNull();
  });

  it("nulls current equity when there's no current valuation, even with a mortgage", () => {
    const property = makeProperty({ currentValuation: null, currentMortgage: makeMortgage() });
    const metrics = computeInvestmentReportMetrics(property);

    expect(metrics.outstandingBalance).not.toBeNull();
    expect(metrics.currentEquity).toBeNull();
  });

  it("nulls current equity when there's no mortgage, even with a valuation", () => {
    const property = makeProperty({ currentValuation: 500_000, currentMortgage: null });
    const metrics = computeInvestmentReportMetrics(property);

    expect(metrics.outstandingBalance).toBeNull();
    expect(metrics.currentEquity).toBeNull();
  });

  // Regression coverage for a real discrepancy found in QA: downPayment must come
  // from the stored downPaymentPercent, not `purchasePrice - mortgage.principal` —
  // that subtraction silently absorbs a financed CMHC premium as if it reduced the
  // down payment, and separately never counted an up-front premium as cash invested.
  it("downPayment and totalCashInvested are unaffected by a FINANCED CMHC premium (premium is inside principal, not cash)", () => {
    const property = makeProperty({
      purchasePrice: 500_000,
      closingCostsLegal: 1_500,
      closingCostsInspection: 500,
      closingCostsAppraisal: 300,
      landTransferTax: 6_475,
      currentMortgage: makeMortgage({
        principal: 424_000, // 400,000 base + 24,000 financed CMHC premium
        downPaymentPercent: 20,
        isCmhcInsured: true,
        cmhcPremium: 24_000,
        cmhcPremiumFinanced: true,
      }),
    });

    const metrics = computeInvestmentReportMetrics(property);

    // 500,000 * 20% — must NOT be 500,000 - 424,000 = 76,000 (the old, buggy result).
    expect(metrics.downPayment).toBe(100_000);
    expect(metrics.totalCashInvested).toBeCloseTo(100_000 + 1_500 + 500 + 300 + 6_475, 6);
  });

  it("downPayment and totalCashInvested count an UP-FRONT (non-financed) CMHC premium as cash invested", () => {
    const property = makeProperty({
      purchasePrice: 500_000,
      closingCostsLegal: 1_500,
      closingCostsInspection: 500,
      closingCostsAppraisal: 300,
      landTransferTax: 6_475,
      currentMortgage: makeMortgage({
        principal: 400_000,
        downPaymentPercent: 20,
        isCmhcInsured: true,
        cmhcPremium: 24_000,
        cmhcPremiumFinanced: false,
      }),
    });

    const metrics = computeInvestmentReportMetrics(property);

    expect(metrics.downPayment).toBe(100_000);
    // Old, buggy behavior never added the up-front premium to cash invested at all.
    expect(metrics.totalCashInvested).toBeCloseTo(100_000 + 1_500 + 500 + 300 + 6_475 + 24_000, 6);
  });

  // Regression coverage for the "editing Rent Roll doesn't affect any numbers"
  // report: live Rent Roll rent must take over from the frozen underwriting
  // snapshot once the property has units, with zero vacancy-rate haircut
  // (real per-unit vacancy is already reflected in the live sum).
  it("uses live Rent Roll rent over the underwritten snapshot when the property has units", () => {
    const property = makeProperty({
      underwrittenGrossAnnualRent: 48_000,
      underwrittenOtherAnnualIncome: 1_200,
      underwrittenVacancyRate: 0.05,
      underwrittenOperatingExpensesTotal: 12_000,
      liveGrossAnnualRent: 42_000,
    });

    const metrics = computeInvestmentReportMetrics(property);

    expect(metrics.grossAnnualRent).toBe(42_000);
    expect(metrics.vacancyLoss).toBe(0);
    expect(metrics.egi).toBeCloseTo(42_000 + 1_200, 6);
  });

  it("still falls back to the underwritten snapshot (with its vacancy rate) when the property has no units yet", () => {
    const property = makeProperty({
      underwrittenGrossAnnualRent: 48_000,
      underwrittenOtherAnnualIncome: 1_200,
      underwrittenVacancyRate: 0.05,
      underwrittenOperatingExpensesTotal: 12_000,
      liveGrossAnnualRent: null,
    });

    const metrics = computeInvestmentReportMetrics(property);

    expect(metrics.grossAnnualRent).toBe(48_000);
    expect(metrics.vacancyLoss).toBeCloseTo(2_400, 6);
  });
});
