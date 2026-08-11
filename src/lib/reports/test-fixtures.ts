import type { MortgageViewModel, PropertyViewModel } from "@/lib/properties/get-property";

/** Shared fixture builders for src/lib/reports/*.test.ts — not itself a test file (vitest only picks up *.test.ts). */

export function makeMortgage(overrides: Partial<MortgageViewModel> = {}): MortgageViewModel {
  return {
    id: "mortgage-1",
    lender: "Test Bank",
    principal: 400_000,
    downPaymentPercent: 20,
    isCmhcInsured: false,
    cmhcPremium: null,
    cmhcPremiumFinanced: false,
    interestRate: 0.05,
    rateType: "FIXED",
    amortizationMonths: 300,
    termMonths: 60,
    startDate: new Date("2024-01-01"),
    ...overrides,
  };
}

export function makeProperty(overrides: Partial<PropertyViewModel> = {}): PropertyViewModel {
  return {
    id: "property-1",
    address: "123 Main St",
    propertyType: "SFH",
    unitCount: 1,
    bedrooms: null,
    bathrooms: null,
    sqft: null,
    yearBuilt: null,
    status: "OWNED",
    purchasePrice: null,
    closingDate: null,
    closingCostsLegal: null,
    closingCostsInspection: null,
    closingCostsAppraisal: null,
    landTransferTax: null,
    landTransferTaxProvince: null,
    firstTimeBuyerRebateApplied: false,
    currentValuation: null,
    underwrittenGrossAnnualRent: null,
    underwrittenOtherAnnualIncome: null,
    underwrittenVacancyRate: null,
    underwrittenOperatingExpensesTotal: null,
    liveGrossAnnualRent: null,
    createdAt: new Date("2024-01-01"),
    currentMortgage: null,
    ...overrides,
  };
}
