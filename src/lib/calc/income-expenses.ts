/** Vacancy loss $ = gross rent × vacancy rate (fraction). */
export function calculateVacancyLoss(grossAnnualRent: number, vacancyRate: number): number {
  return grossAnnualRent * vacancyRate;
}

/** Effective Gross Income = gross rent + other income − vacancy loss. */
export function calculateEGI(grossAnnualRent: number, otherAnnualIncome: number, vacancyLoss: number): number {
  return grossAnnualRent + otherAnnualIncome - vacancyLoss;
}

/**
 * Sum of all operating expense line items (property tax, insurance,
 * utilities, property management, maintenance reserve, HOA/condo fees,
 * landscaping/snow removal, etc). Deliberately excludes mortgage principal
 * & interest — those are financing costs, not operating costs (PRD §7.2).
 */
export function calculateOperatingExpensesTotal(lineItems: Record<string, number>): number {
  return Object.values(lineItems).reduce((sum, value) => sum + value, 0);
}

/** Net Operating Income = EGI − operating expenses. */
export function calculateNOI(egi: number, operatingExpensesTotal: number): number {
  return egi - operatingExpensesTotal;
}

/** Cap rate = NOI ÷ purchase price (or current value), as a fraction. */
export function calculateCapRate(noi: number, priceOrValue: number): number {
  return noi / priceOrValue;
}

/** Annualizes a fixed monthly mortgage payment into total annual debt service (P&I). */
export function calculateAnnualDebtService(monthlyMortgagePayment: number): number {
  return monthlyMortgagePayment * 12;
}

/** Cash flow before tax = NOI − total annual debt service (P&I). */
export function calculateCashFlow(noi: number, annualDebtService: number): number {
  return noi - annualDebtService;
}

/** Total cash invested = down payment + closing costs + rehab budget (0 for a non-BRRRR deal). */
export function calculateTotalCashInvested(downPayment: number, closingCosts: number, rehabBudget = 0): number {
  return downPayment + closingCosts + rehabBudget;
}

/** Cash-on-cash return = annual pre-tax cash flow ÷ total cash invested, as a fraction. */
export function calculateCashOnCashReturn(annualCashFlow: number, totalCashInvested: number): number {
  return annualCashFlow / totalCashInvested;
}
