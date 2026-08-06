import { describe, expect, it } from "vitest";
import {
  calculateAnnualDebtService,
  calculateCapRate,
  calculateCashFlow,
  calculateCashOnCashReturn,
  calculateEGI,
  calculateNOI,
  calculateOperatingExpensesTotal,
  calculateTotalCashInvested,
  calculateVacancyLoss,
} from "./income-expenses";

describe("calculateVacancyLoss", () => {
  it("$36,000 rent @ 5% vacancy => $1,800", () => {
    expect(calculateVacancyLoss(36_000, 0.05)).toBeCloseTo(1_800, 6);
  });
});

describe("calculateEGI", () => {
  it("adds other income and subtracts vacancy loss", () => {
    // 36,000 + 600 - 1,800 = 34,800
    expect(calculateEGI(36_000, 600, 1_800)).toBeCloseTo(34_800, 6);
  });
});

describe("calculateOperatingExpensesTotal", () => {
  it("sums arbitrary named line items", () => {
    const total = calculateOperatingExpensesTotal({
      propertyTax: 4_000,
      insurance: 1_200,
      utilities: 800,
      propertyManagement: 3_480,
      maintenanceReserve: 1_800,
      landscapingSnow: 720,
    });
    expect(total).toBeCloseTo(12_000, 6);
  });

  it("returns 0 for no line items", () => {
    expect(calculateOperatingExpensesTotal({})).toBe(0);
  });
});

describe("calculateNOI", () => {
  it("EGI minus opex", () => {
    expect(calculateNOI(34_800, 12_000)).toBeCloseTo(22_800, 6);
  });
});

describe("calculateCapRate", () => {
  it("NOI over price", () => {
    // 22,800 / 400,000 = 0.057
    expect(calculateCapRate(22_800, 400_000)).toBeCloseTo(0.057, 8);
  });
});

describe("calculateAnnualDebtService", () => {
  it("annualizes a monthly payment", () => {
    expect(calculateAnnualDebtService(1_744.81)).toBeCloseTo(20_937.72, 2);
  });
});

describe("calculateCashFlow", () => {
  it("NOI minus annual debt service", () => {
    expect(calculateCashFlow(22_800, 20_937.72)).toBeCloseTo(1_862.28, 2);
  });

  it("goes negative when debt service exceeds NOI", () => {
    expect(calculateCashFlow(10_000, 20_000)).toBe(-10_000);
  });
});

describe("calculateTotalCashInvested", () => {
  it("sums down payment, closing costs, and rehab", () => {
    expect(calculateTotalCashInvested(80_000, 5_000)).toBe(85_000);
    expect(calculateTotalCashInvested(80_000, 5_000, 40_000)).toBe(125_000);
  });
});

describe("calculateCashOnCashReturn", () => {
  it("annual cash flow over cash invested", () => {
    // 1,862.28 / 85,000 = 0.021909...
    expect(calculateCashOnCashReturn(1_862.28, 85_000)).toBeCloseTo(0.021909, 6);
  });

  it("can be negative for a cash-flow-negative deal", () => {
    expect(calculateCashOnCashReturn(-5_000, 100_000)).toBeCloseTo(-0.05, 8);
  });
});
