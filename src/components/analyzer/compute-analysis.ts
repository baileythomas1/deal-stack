import {
  calculateAnnualDebtService,
  calculateBrrrrRefinanceTest,
  calculateCapRate,
  calculateCashFlow,
  calculateCashOnCashReturn,
  calculateCmhcPremium,
  calculateDownPayment,
  calculateDSCR,
  calculateEGI,
  calculateEquityGrowth,
  calculateHouseHackEffectiveHousingCost,
  calculateInvestmentScore,
  calculateIRR,
  calculateLandTransferTax,
  calculateLoanToValue,
  calculateMonthlyMortgagePayment,
  calculateMortgageAmount,
  calculateNOI,
  calculateOperatingExpensesTotal,
  calculateRiskScore,
  calculateROIYear1,
  calculateTotalCashInvested,
  calculateVacancyLoss,
  generateAmortizationSchedule,
  getDscrRating,
  sumPrincipalPaid,
  type DscrRating,
  type LandTransferTaxResult,
  type ScoreBreakdown,
  type BrrrrRefinanceTestResult,
} from "@/lib/calc";
import type { AnalyzerFormState } from "./types";

/**
 * This module only ORCHESTRATES calc engine calls: it maps form-shaped
 * input into the parameter shapes each `@/lib/calc` function expects, and
 * assembles their outputs into one result object. No financial formula is
 * implemented here — every number comes from an imported calc function.
 */

export interface SensitivityAdjustments {
  /** e.g. -0.10 for the "rent -10%" slider */
  rentDeltaRate?: number;
  /** e.g. +0.05 for the "vacancy +5pp" slider */
  vacancyDeltaPoints?: number;
  /** e.g. +0.015 for the "rate +150bps" slider */
  rateDeltaPoints?: number;
  /** e.g. +0.15 for the "expenses +15%" slider */
  expensesDeltaRate?: number;
  /** stress test: one unplanned repair, subtracted directly from cash flow */
  oneTimeRepairCost?: number;
  /** stress test: one additional month vacant on top of the assumed vacancy rate */
  oneMonthVacancyShock?: boolean;
}

export interface AnalysisResult {
  downPayment: number;
  baseMortgageAmount: number;
  ltv: number;
  cmhcPremium: number;
  mortgageAmount: number;
  monthlyMortgagePayment: number;
  annualDebtService: number;

  landTransferTax: LandTransferTaxResult;
  totalCashInvested: number;

  grossAnnualRent: number;
  vacancyLoss: number;
  egi: number;
  operatingExpensesTotal: number;
  noi: number;

  capRate: number;
  cashFlow: number;
  cashOnCash: number;
  dscr: number;
  dscrRating: DscrRating;
  roiYear1: number;
  equityGrowth: { appreciation: number; principalPaydown: number; totalEquityGrowth: number };
  irr: number | null;

  houseHackEffectiveHousingCost: number | null;
  brrrr: BrrrrRefinanceTestResult | null;

  investmentScore: ScoreBreakdown;
  riskScore: ScoreBreakdown;
}

export function computeAnalysis(form: AnalyzerFormState, adjustments: SensitivityAdjustments = {}): AnalysisResult {
  const { purchase, financing, income, expenses, strategy, assumptions } = form;
  const price = purchase.purchasePrice;
  const unitCount = income.units.length;

  const downPayment = calculateDownPayment(price, financing.downPaymentRate);
  const baseMortgageAmount = calculateMortgageAmount(price, downPayment);
  const ltv = calculateLoanToValue(baseMortgageAmount, price);

  const cmhcPremium = financing.isCmhcInsured ? calculateCmhcPremium(baseMortgageAmount, price) : 0;
  const mortgageAmount = calculateMortgageAmount(
    price,
    downPayment,
    cmhcPremium,
    financing.isCmhcInsured && financing.cmhcPremiumFinanced
  );

  const interestRate = financing.interestRate + (adjustments.rateDeltaPoints ?? 0);
  const monthlyMortgagePayment = calculateMonthlyMortgagePayment(mortgageAmount, interestRate, financing.amortizationMonths);
  const annualDebtService = calculateAnnualDebtService(monthlyMortgagePayment);

  const landTransferTax = calculateLandTransferTax({
    purchasePrice: price,
    province: purchase.province,
    municipality: purchase.municipality || undefined,
    unitCount,
    isFirstTimeBuyer: purchase.isFirstTimeBuyer,
  });

  const cmhcCashCost = financing.isCmhcInsured && !financing.cmhcPremiumFinanced ? cmhcPremium : 0;
  const closingCosts =
    purchase.closingCostsLegal + purchase.closingCostsInspection + purchase.closingCostsAppraisal + landTransferTax.netTax + cmhcCashCost;
  const totalCashInvested = calculateTotalCashInvested(downPayment, closingCosts, strategy.isBrrrr ? strategy.rehabBudget : 0);

  const baseGrossAnnualRent = income.units.reduce((sum, u) => sum + u.monthlyRent, 0) * 12;
  const grossAnnualRent = baseGrossAnnualRent * (1 + (adjustments.rentDeltaRate ?? 0));
  const otherAnnualIncome = income.otherMonthlyIncome * 12;
  const vacancyRate = income.vacancyRate + (adjustments.vacancyDeltaPoints ?? 0);
  const vacancyLoss = calculateVacancyLoss(grossAnnualRent, vacancyRate);
  let egi = calculateEGI(grossAnnualRent, otherAnnualIncome, vacancyLoss);
  if (adjustments.oneMonthVacancyShock) {
    egi -= grossAnnualRent / 12;
  }

  const baseOperatingExpensesTotal = calculateOperatingExpensesTotal({
    propertyTax: expenses.propertyTax,
    insurance: expenses.insurance,
    utilities: expenses.utilities,
    propertyManagement: expenses.propertyManagementFee,
    maintenanceReserve: expenses.maintenanceReserve,
    hoaCondoFees: expenses.hoaCondoFees,
    landscapingSnow: expenses.landscapingSnow,
  });
  const operatingExpensesTotal = baseOperatingExpensesTotal * (1 + (adjustments.expensesDeltaRate ?? 0));

  const noi = calculateNOI(egi, operatingExpensesTotal);
  const capRate = calculateCapRate(noi, price);
  let cashFlow = calculateCashFlow(noi, annualDebtService);
  if (adjustments.oneTimeRepairCost) {
    cashFlow -= adjustments.oneTimeRepairCost;
  }
  const cashOnCash = calculateCashOnCashReturn(cashFlow, totalCashInvested);
  const dscr = calculateDSCR(noi, annualDebtService);
  const dscrRating = getDscrRating(dscr);

  const schedule = generateAmortizationSchedule(mortgageAmount, interestRate, financing.amortizationMonths);
  const year1Principal = sumPrincipalPaid(schedule, 1, 12);
  const year1Appreciation = price * assumptions.appreciationRate;
  const roiYear1 = calculateROIYear1(cashFlow, year1Principal, year1Appreciation, totalCashInvested);

  const holdingMonths = Math.min(Math.max(1, Math.round(assumptions.holdingPeriodYears * 12)), schedule.length);
  const principalOverHolding = sumPrincipalPaid(schedule, 1, holdingMonths);
  const equityGrowth = calculateEquityGrowth(price, assumptions.appreciationRate, assumptions.holdingPeriodYears, principalOverHolding);

  let irr: number | null = null;
  try {
    const futureValue = price * Math.pow(1 + assumptions.appreciationRate, assumptions.holdingPeriodYears);
    const balanceAtExit = schedule[holdingMonths - 1]?.balance ?? mortgageAmount;
    const sellingCosts = futureValue * assumptions.sellingCostRate;
    const netSaleProceeds = futureValue - sellingCosts - balanceAtExit;
    const holdYears = Math.max(1, Math.round(assumptions.holdingPeriodYears));
    const interimYears = Array.from({ length: Math.max(0, holdYears - 1) }, () => cashFlow);
    const cashFlows = [-totalCashInvested, ...interimYears, cashFlow + netSaleProceeds];
    irr = calculateIRR(cashFlows);
  } catch {
    irr = null;
  }

  const ownerUnit = income.units.find((u) => u.isOwnerOccupied);
  const houseHackEffectiveHousingCost = ownerUnit
    ? calculateHouseHackEffectiveHousingCost(
        annualDebtService,
        operatingExpensesTotal,
        1 / Math.max(1, unitCount),
        income.units.filter((u) => !u.isOwnerOccupied).reduce((sum, u) => sum + u.monthlyRent, 0) * 12
      )
    : null;

  let brrrr: BrrrrRefinanceTestResult | null = null;
  if (strategy.isBrrrr && strategy.arv > 0) {
    const allInCost = calculateTotalCashInvested(
      price,
      purchase.closingCostsLegal + purchase.closingCostsInspection + purchase.closingCostsAppraisal,
      strategy.rehabBudget
    );
    brrrr = calculateBrrrrRefinanceTest(strategy.arv, strategy.refinanceLtv, allInCost);
  }

  const totalRent = income.units.reduce((sum, u) => sum + u.monthlyRent, 0);
  const largestUnitRentShare = totalRent > 0 ? Math.max(...income.units.map((u) => u.monthlyRent)) / totalRent : 0;

  const investmentScore = calculateInvestmentScore({
    cashOnCash,
    dscr,
    capRateSpreadVsMarket: capRate - assumptions.marketCapRate,
    appreciationRate: assumptions.appreciationRate,
  });

  const riskScore = calculateRiskScore({
    vacancySensitivity: largestUnitRentShare,
    rateResetExposure: financing.rateType === "VARIABLE" ? 1 : 0,
    singleTenantConcentration: largestUnitRentShare,
    deferredMaintenance: assumptions.conditionSeverity,
  });

  return {
    downPayment,
    baseMortgageAmount,
    ltv,
    cmhcPremium,
    mortgageAmount,
    monthlyMortgagePayment,
    annualDebtService,
    landTransferTax,
    totalCashInvested,
    grossAnnualRent,
    vacancyLoss,
    egi,
    operatingExpensesTotal,
    noi,
    capRate,
    cashFlow,
    cashOnCash,
    dscr,
    dscrRating,
    roiYear1,
    equityGrowth,
    irr,
    houseHackEffectiveHousingCost,
    brrrr,
    investmentScore,
    riskScore,
  };
}
