import { describe, expect, it } from "vitest";
import {
  calculateAnnualDebtService,
  calculateCapRate,
  calculateCashFlow,
  calculateCashOnCashReturn,
  calculateCmhcPremium,
  calculateDownPayment,
  calculateDSCR,
  calculateEGI,
  calculateEquityGrowth,
  calculateHouseHackEffectiveHousingCost,
  calculateIRR,
  calculateLandTransferTax,
  calculateLoanToValue,
  calculateMonthlyMortgagePayment,
  calculateMortgageAmount,
  calculateNOI,
  calculateOperatingExpensesTotal,
  calculateROIYear1,
  calculateTotalCashInvested,
  calculateVacancyLoss,
  calculateBrrrrRefinanceTest,
  generateAmortizationSchedule,
  getDscrRating,
  sumPrincipalPaid,
} from "./index";

/**
 * These three scenarios exercise the full calc engine end-to-end against
 * numbers hand-derived independently (via a separate script, not this
 * codebase) before this file was written. Every expected value below is
 * that independent computation, not a value read back from the code under
 * test.
 */

describe("Scenario 1: Toronto duplex house hack (first-time buyer)", () => {
  const price = 750_000;
  const downPaymentRate = 0.2;
  const interestRate = 0.0525;
  const amortMonths = 300;

  const downPayment = calculateDownPayment(price, downPaymentRate);
  const mortgageAmount = calculateMortgageAmount(price, downPayment);
  const monthlyPayment = calculateMonthlyMortgagePayment(mortgageAmount, interestRate, amortMonths);
  const annualDebtService = calculateAnnualDebtService(monthlyPayment);

  const ltt = calculateLandTransferTax({
    purchasePrice: price,
    province: "ON",
    municipality: "Toronto",
    unitCount: 2,
    isFirstTimeBuyer: true,
  });

  const closingCosts = 3_000;
  const totalCashInvested = calculateTotalCashInvested(downPayment, closingCosts + ltt.netTax);

  const grossRent = (2_000 + 2_200) * 12; // both units at market rent, full-rental view
  const vacancyRate = 0.04;
  const vacancyLoss = calculateVacancyLoss(grossRent, vacancyRate);
  const egi = calculateEGI(grossRent, 0, vacancyLoss);
  const opex = calculateOperatingExpensesTotal({
    propertyTax: 4_500,
    insurance: 1_800,
    utilities: 1_200,
    maintenanceReserve: 2_000,
    landscapingSnow: 600,
  });
  const noi = calculateNOI(egi, opex);
  const cashFlow = calculateCashFlow(noi, annualDebtService);

  it("down payment, mortgage, and LTV", () => {
    expect(downPayment).toBe(150_000);
    expect(mortgageAmount).toBe(600_000);
    expect(calculateLoanToValue(mortgageAmount, price)).toBeCloseTo(0.8, 10);
  });

  it("mortgage payment matches independent computation", () => {
    expect(monthlyPayment).toBeCloseTo(3_575.51, 2);
    expect(annualDebtService).toBeCloseTo(42_906.1, 1);
  });

  it("land transfer tax: both ON provincial and Toronto MLTT rebates cap at their max (tax exceeds the cap)", () => {
    expect(ltt.provincialTax).toBeCloseTo(11_475, 6);
    expect(ltt.municipalTax).toBeCloseTo(11_475, 6);
    expect(ltt.provincialRebate).toBe(4_000);
    expect(ltt.municipalRebate).toBe(4_475);
    expect(ltt.netTax).toBeCloseTo(14_475, 6);
  });

  it("total cash invested", () => {
    expect(totalCashInvested).toBeCloseTo(167_475, 2);
  });

  it("full-rental NOI, cap rate, DSCR — a thin/negative-cash-flow deal on a pure rental basis", () => {
    expect(grossRent).toBe(50_400);
    expect(vacancyLoss).toBeCloseTo(2_016, 6);
    expect(egi).toBeCloseTo(48_384, 6);
    expect(opex).toBe(10_100);
    expect(noi).toBeCloseTo(38_284, 6);
    expect(calculateCapRate(noi, price)).toBeCloseTo(0.051045, 5);
    expect(cashFlow).toBeCloseTo(-4_622.1, 1);
    expect(calculateCashOnCashReturn(cashFlow, totalCashInvested)).toBeCloseTo(-0.0276, 3);
    const dscr = calculateDSCR(noi, annualDebtService);
    expect(dscr).toBeCloseTo(0.8923, 3);
    expect(getDscrRating(dscr)).toBe("red");
  });

  it("house-hack effective housing cost is near break-even — the actual point of house hacking", () => {
    // Owner occupies 1 of 2 units (50% share); only the other unit's actual
    // rent ($2,200/mo) offsets the owner's share of debt service + opex.
    const cost = calculateHouseHackEffectiveHousingCost(annualDebtService, opex, 0.5, 2_200 * 12);
    expect(cost).toBeCloseTo(103.05, 1); // ~$103/year, i.e. ~$8.59/month all-in
  });
});

describe("Scenario 2: BRRRR — 3-unit multiplex, non-Toronto Ontario", () => {
  const purchasePrice = 220_000;
  const rehabBudget = 60_000;
  const holdingCosts = 8_000;
  const allInCost = calculateTotalCashInvested(purchasePrice, holdingCosts, rehabBudget);

  const arv = 340_000;
  const refinanceLtv = 0.75;
  const brrrr = calculateBrrrrRefinanceTest(arv, refinanceLtv, allInCost);

  // Post-refinance economics: the new mortgage equals the cash-out proceeds.
  const newMortgage = brrrr.refinanceProceeds;
  const interestRate = 0.06;
  const amortMonths = 300;
  const monthlyPayment = calculateMonthlyMortgagePayment(newMortgage, interestRate, amortMonths);
  const annualDebtService = calculateAnnualDebtService(monthlyPayment);

  const grossRent = 3 * 1_100 * 12;
  const vacancyLoss = calculateVacancyLoss(grossRent, 0.05);
  const egi = calculateEGI(grossRent, 0, vacancyLoss);
  const opex = calculateOperatingExpensesTotal({
    propertyTax: 3_200,
    insurance: 1_600,
    utilities: 900,
    propertyManagement: 2_376,
    maintenanceReserve: 1_800,
    misc: 500,
  });
  const noi = calculateNOI(egi, opex);
  const cashFlow = calculateCashFlow(noi, annualDebtService);

  it("all-in cost", () => {
    expect(allInCost).toBe(288_000);
  });

  it("refinance test: does NOT return 100% of capital — $33,000 stays in the deal", () => {
    expect(brrrr.refinanceProceeds).toBe(255_000);
    expect(brrrr.capitalLeftInDeal).toBeCloseTo(33_000, 6);
    expect(brrrr.percentCapitalReturned).toBeCloseTo(0.885417, 5);
    expect(brrrr.returnsAllCapital).toBe(false);
  });

  it("post-refinance mortgage payment", () => {
    expect(monthlyPayment).toBeCloseTo(1_631.51, 2);
    expect(annualDebtService).toBeCloseTo(19_578.08, 1);
  });

  it("post-refinance NOI, DSCR (green), and cash flow", () => {
    expect(grossRent).toBe(39_600);
    expect(egi).toBeCloseTo(37_620, 6);
    expect(noi).toBeCloseTo(27_244, 6);
    const dscr = calculateDSCR(noi, annualDebtService);
    expect(dscr).toBeCloseTo(1.3916, 3);
    expect(getDscrRating(dscr)).toBe("green");
    expect(cashFlow).toBeCloseTo(7_665.92, 1);
  });

  it("cash-on-cash measured against capital still left in the deal is very strong — the BRRRR payoff", () => {
    const cashOnCash = calculateCashOnCashReturn(cashFlow, brrrr.capitalLeftInDeal);
    expect(cashOnCash).toBeCloseTo(0.2323, 3);
  });
});

describe("Scenario 3: straight rental SFH, CMHC-insured, 5-year hold with sale", () => {
  const price = 450_000;
  const downPaymentRate = 0.1;
  const interestRate = 0.0575;
  const amortMonths = 300;

  const downPayment = calculateDownPayment(price, downPaymentRate);
  const baseMortgage = calculateMortgageAmount(price, downPayment);
  const ltv = calculateLoanToValue(baseMortgage, price);
  const cmhcPremium = calculateCmhcPremium(baseMortgage, price);
  const mortgageAmount = calculateMortgageAmount(price, downPayment, cmhcPremium, true);

  const monthlyPayment = calculateMonthlyMortgagePayment(mortgageAmount, interestRate, amortMonths);
  const annualDebtService = calculateAnnualDebtService(monthlyPayment);

  const ltt = calculateLandTransferTax({
    purchasePrice: price,
    province: "ON",
    unitCount: 1,
    isFirstTimeBuyer: false,
  });
  const closingCosts = 2_400;
  const totalCashInvested = calculateTotalCashInvested(downPayment, closingCosts + ltt.netTax);

  const grossRent = 2_600 * 12;
  const vacancyLoss = calculateVacancyLoss(grossRent, 0.04);
  const egi = calculateEGI(grossRent, 0, vacancyLoss);
  const opex = calculateOperatingExpensesTotal({
    propertyTax: 3_800,
    insurance: 1_400,
    maintenanceReserve: 1_560,
    landscapingSnow: 500,
    propertyManagement: 2_496,
  });
  const noi = calculateNOI(egi, opex);
  const cashFlow = calculateCashFlow(noi, annualDebtService);

  const schedule = generateAmortizationSchedule(mortgageAmount, interestRate, amortMonths);

  it("down payment, CMHC premium (90% LTV tier), and mortgage amount", () => {
    expect(downPayment).toBe(45_000);
    expect(baseMortgage).toBe(405_000);
    expect(ltv).toBeCloseTo(0.9, 10);
    expect(cmhcPremium).toBeCloseTo(12_555, 6); // 405,000 * 3.1% (90% LTV tier)
    expect(mortgageAmount).toBeCloseTo(417_555, 6);
  });

  it("mortgage payment and land transfer tax (no rebate — not a first-time buyer)", () => {
    expect(monthlyPayment).toBeCloseTo(2_609.81, 2);
    expect(ltt.netTax).toBeCloseTo(5_475, 6);
    expect(totalCashInvested).toBeCloseTo(52_875, 2);
  });

  it("this is a thin-margin Ontario SFH rental: negative cash flow, red DSCR — a common real dynamic, not a bug", () => {
    expect(noi).toBeCloseTo(20_196, 6);
    const dscr = calculateDSCR(noi, annualDebtService);
    expect(dscr).toBeCloseTo(0.6449, 3);
    expect(getDscrRating(dscr)).toBe("red");
    expect(cashFlow).toBeCloseTo(-11_121.73, 1);
    expect(calculateCashOnCashReturn(cashFlow, totalCashInvested)).toBeCloseTo(-0.2103, 3);
  });

  it("year-1 ROI and 5-year equity growth", () => {
    const year1Principal = sumPrincipalPaid(schedule, 1, 12);
    expect(year1Principal).toBeCloseTo(7_791.83, 1);

    const year1Appreciation = price * 0.03; // simple (non-compounded) year-1 view
    const roiYear1 = calculateROIYear1(cashFlow, year1Principal, year1Appreciation, totalCashInvested);
    expect(roiYear1).toBeCloseTo(0.19234, 4);

    const principal5yr = sumPrincipalPaid(schedule, 1, 60);
    const equity = calculateEquityGrowth(price, 0.03, 5, principal5yr);
    expect(principal5yr).toBeCloseTo(43_776.78, 1);
    expect(equity.appreciation).toBeCloseTo(71_673.33, 1);
    expect(equity.totalEquityGrowth).toBeCloseTo(115_450.11, 1);
  });

  it("5-year IRR including sale proceeds nets out to a small positive return despite negative cash flow", () => {
    const futureValue = price * Math.pow(1.03, 5);
    const balanceAfter5Years = schedule[59].balance;
    const sellingCosts = futureValue * 0.05;
    const netSaleProceeds = futureValue - sellingCosts - balanceAfter5Years;

    expect(balanceAfter5Years).toBeCloseTo(373_778.22, 1);
    expect(netSaleProceeds).toBeCloseTo(121_811.44, 1);

    const cashFlows = [-totalCashInvested, cashFlow, cashFlow, cashFlow, cashFlow, cashFlow + netSaleProceeds];
    const irr = calculateIRR(cashFlows);
    expect(irr).toBeCloseTo(0.033512, 5);
  });
});
