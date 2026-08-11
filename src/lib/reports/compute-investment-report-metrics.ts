import {
  calculateAnnualDebtService,
  calculateCapRate,
  calculateCashFlow,
  calculateCashOnCashReturn,
  calculateDownPayment,
  calculateDSCR,
  calculateEGI,
  calculateMonthlyMortgagePayment,
  calculateNOI,
  calculateTotalCashInvested,
  getDscrRating,
  type DscrRating,
} from "@/lib/calc";
import { computeMortgageStatus } from "@/components/property-workspace/mortgage-status";
import { resolveGrossAnnualRentAndVacancyLoss } from "@/lib/properties/live-financials";
import type { PropertyViewModel } from "@/lib/properties/get-property";

export interface InvestmentReportMetrics {
  grossAnnualRent: number | null;
  vacancyLoss: number | null;
  egi: number | null;
  operatingExpensesTotal: number | null;
  noi: number | null;
  monthlyMortgagePayment: number | null;
  annualDebtService: number | null;
  capRate: number | null;
  annualCashFlow: number | null;
  monthlyCashFlow: number | null;
  downPayment: number | null;
  totalCashInvested: number | null;
  cashOnCashReturn: number | null;
  dscr: number | null;
  dscrRating: DscrRating | null;
  outstandingBalance: number | null;
  currentEquity: number | null;
}

/**
 * Every metric derived purely from real, persisted Property + Mortgage
 * data — mirrors the Overview tab's exact null-handling (a missing input
 * nulls only the fields that depend on it, nothing coerced to 0 or
 * invented). Investment Score / Risk Score are deliberately excluded: their
 * inputs (comp-market cap rate, appreciation assumption, 4 risk factors)
 * only ever existed as ephemeral Analyzer-form fields, never persisted on
 * Property, so including them here would mean fabricating numbers.
 */
export function computeInvestmentReportMetrics(property: PropertyViewModel): InvestmentReportMetrics {
  const mortgage = property.currentMortgage;
  const mortgageStatus = mortgage ? computeMortgageStatus(mortgage) : null;

  const resolvedRent = resolveGrossAnnualRentAndVacancyLoss(
    property.liveGrossAnnualRent,
    property.underwrittenGrossAnnualRent,
    property.underwrittenVacancyRate
  );
  let grossAnnualRent: number | null = null;
  let vacancyLoss: number | null = null;
  let egi: number | null = null;
  let operatingExpensesTotal: number | null = null;
  let noi: number | null = null;
  let capRate: number | null = null;

  if (resolvedRent.hasData) {
    grossAnnualRent = resolvedRent.grossAnnualRent;
    vacancyLoss = resolvedRent.vacancyLoss;
    const otherAnnualIncome = property.underwrittenOtherAnnualIncome ?? 0;
    operatingExpensesTotal = property.underwrittenOperatingExpensesTotal ?? 0;

    egi = calculateEGI(grossAnnualRent, otherAnnualIncome, vacancyLoss);
    noi = calculateNOI(egi, operatingExpensesTotal);
    capRate = property.purchasePrice !== null ? calculateCapRate(noi, property.purchasePrice) : null;
  }

  const monthlyMortgagePayment = mortgage
    ? calculateMonthlyMortgagePayment(mortgage.principal, mortgage.interestRate, mortgage.amortizationMonths)
    : null;
  const annualDebtService = monthlyMortgagePayment !== null ? calculateAnnualDebtService(monthlyMortgagePayment) : null;

  const annualCashFlow = noi !== null && annualDebtService !== null ? calculateCashFlow(noi, annualDebtService) : null;
  const monthlyCashFlow = annualCashFlow !== null ? annualCashFlow / 12 : null;

  const downPayment =
    property.purchasePrice !== null && mortgage?.downPaymentPercent != null
      ? calculateDownPayment(property.purchasePrice, mortgage.downPaymentPercent / 100)
      : null;
  // Mirrors compute-analysis.ts's cmhcCashCost: only counts toward cash invested
  // when the premium was paid up front — a financed premium is already inside
  // mortgage.principal, not cash out of pocket.
  const cmhcCashCost = mortgage?.isCmhcInsured && !mortgage.cmhcPremiumFinanced ? (mortgage.cmhcPremium ?? 0) : 0;
  const closingCosts =
    (property.closingCostsLegal ?? 0) +
    (property.closingCostsInspection ?? 0) +
    (property.closingCostsAppraisal ?? 0) +
    (property.landTransferTax ?? 0) +
    cmhcCashCost;
  const totalCashInvested = downPayment !== null ? calculateTotalCashInvested(downPayment, closingCosts) : null;
  const cashOnCashReturn =
    annualCashFlow !== null && totalCashInvested !== null && totalCashInvested !== 0
      ? calculateCashOnCashReturn(annualCashFlow, totalCashInvested)
      : null;

  const dscr = noi !== null && annualDebtService !== null && annualDebtService !== 0 ? calculateDSCR(noi, annualDebtService) : null;
  const dscrRating = dscr !== null ? getDscrRating(dscr) : null;

  const outstandingBalance = mortgageStatus?.outstandingBalance ?? null;
  const currentEquity =
    property.currentValuation !== null && outstandingBalance !== null ? property.currentValuation - outstandingBalance : null;

  return {
    grossAnnualRent,
    vacancyLoss,
    egi,
    operatingExpensesTotal,
    noi,
    monthlyMortgagePayment,
    annualDebtService,
    capRate,
    annualCashFlow,
    monthlyCashFlow,
    downPayment,
    totalCashInvested,
    cashOnCashReturn,
    dscr,
    dscrRating,
    outstandingBalance,
    currentEquity,
  };
}
