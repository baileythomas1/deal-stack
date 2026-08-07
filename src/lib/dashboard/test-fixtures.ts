import type {
  DashboardLeaseViewModel,
  DashboardMortgageViewModel,
  DashboardPropertyViewModel,
  DashboardUnitViewModel,
} from "./get-dashboard-data";

/** Shared fixture builders for src/lib/dashboard/*.test.ts — not itself a test file (vitest only picks up *.test.ts). */

export function makeMortgage(overrides: Partial<DashboardMortgageViewModel> = {}): DashboardMortgageViewModel {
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
    createdAt: new Date("2024-01-01"),
    ...overrides,
  };
}

export function makeLease(overrides: Partial<DashboardLeaseViewModel> = {}): DashboardLeaseViewModel {
  return {
    id: "lease-1",
    tenantName: "Jane Tenant",
    startDate: new Date("2024-01-01"),
    endDate: null,
    rentAmount: 1_800,
    status: "ACTIVE",
    paymentStatus: "PAID",
    lastRentIncreaseDate: null,
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date("2024-01-01"),
    ...overrides,
  };
}

export function makeUnit(overrides: Partial<DashboardUnitViewModel> = {}): DashboardUnitViewModel {
  return {
    id: "unit-1",
    label: "Unit 1",
    createdAt: new Date("2024-01-01"),
    activeLease: null,
    leases: [],
    ...overrides,
  };
}

export function makeProperty(overrides: Partial<DashboardPropertyViewModel> = {}): DashboardPropertyViewModel {
  return {
    id: "property-1",
    address: "123 Main St",
    propertyType: "SFH",
    unitCount: 1,
    createdAt: new Date("2024-01-01"),
    currentValuation: null,
    underwrittenGrossAnnualRent: null,
    underwrittenOtherAnnualIncome: null,
    underwrittenVacancyRate: null,
    underwrittenOperatingExpensesTotal: null,
    currentMortgage: null,
    units: [],
    ...overrides,
  };
}
