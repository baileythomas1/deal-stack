import type { ProvinceCode } from "@/lib/calc";

/**
 * UI-layer types for the Deal Analyzer form. Deliberately separate from the
 * calc engine's own types (src/lib/calc/types.ts) and from the Prisma
 * schema — this is presentation shape, not domain logic, and a client
 * component can't import the Prisma client anyway.
 */

export type UiPropertyType = "SFH" | "DUPLEX_FOURPLEX" | "FIVE_PLUS_UNIT" | "CONDO";
export type UiRateType = "FIXED" | "VARIABLE";

export const PROPERTY_TYPE_OPTIONS: { value: UiPropertyType; label: string }[] = [
  { value: "SFH", label: "Single-family home" },
  { value: "DUPLEX_FOURPLEX", label: "Duplex – Fourplex" },
  { value: "FIVE_PLUS_UNIT", label: "5+ unit multiplex" },
  { value: "CONDO", label: "Condo" },
];

export interface UnitInput {
  id: string;
  label: string;
  monthlyRent: number;
  isOwnerOccupied: boolean;
}

export interface AnalyzerFormState {
  property: {
    address: string;
    propertyType: UiPropertyType;
    // Unit count is derived from income.units.length, not stored here — a
    // separately-editable count would risk drifting out of sync with the
    // actual unit rows, and unit count feeds real calc inputs (Toronto LTT
    // bracket choice, house-hack owner share), so there must be one source
    // of truth.
    bedsPerUnit: number;
    bathsPerUnit: number;
    sqft: number;
    yearBuilt: number;
  };
  purchase: {
    purchasePrice: number;
    closingDate: string;
    closingCostsLegal: number;
    closingCostsInspection: number;
    closingCostsAppraisal: number;
    province: ProvinceCode;
    municipality: "" | "Toronto";
    isFirstTimeBuyer: boolean;
  };
  financing: {
    lender: string;
    downPaymentRate: number;
    isCmhcInsured: boolean;
    cmhcPremiumFinanced: boolean;
    interestRate: number;
    amortizationMonths: number;
    termMonths: number;
    rateType: UiRateType;
  };
  income: {
    units: UnitInput[];
    otherMonthlyIncome: number;
    vacancyRate: number;
  };
  expenses: {
    propertyTax: number;
    insurance: number;
    utilities: number;
    propertyManagementFee: number;
    maintenanceReserve: number;
    hoaCondoFees: number;
    landscapingSnow: number;
  };
  strategy: {
    isBrrrr: boolean;
    rehabBudget: number;
    arv: number;
    refinanceLtv: number;
  };
  assumptions: {
    /** 0 / 0.02 / 0.04 toggle per PRD §7.2 ("show me at 0%/2%/4%") */
    appreciationRate: number;
    holdingPeriodYears: number;
    sellingCostRate: number;
    marketCapRate: number;
    /** 0 (no flags) to 1 (severe), caller-assessed condition input for Risk Score */
    conditionSeverity: number;
  };
}

export function makeUnit(overrides: Partial<UnitInput> = {}): UnitInput {
  return {
    id: crypto.randomUUID(),
    label: "New unit",
    monthlyRent: 0,
    isOwnerOccupied: false,
    ...overrides,
  };
}

export function defaultFormState(): AnalyzerFormState {
  return {
    property: {
      address: "",
      propertyType: "DUPLEX_FOURPLEX",
      bedsPerUnit: 2,
      bathsPerUnit: 1,
      sqft: 1800,
      yearBuilt: 1985,
    },
    purchase: {
      purchasePrice: 750_000,
      closingDate: "",
      closingCostsLegal: 2_000,
      closingCostsInspection: 600,
      closingCostsAppraisal: 400,
      province: "ON",
      municipality: "Toronto",
      isFirstTimeBuyer: true,
    },
    financing: {
      lender: "",
      downPaymentRate: 0.2,
      isCmhcInsured: false,
      cmhcPremiumFinanced: true,
      interestRate: 0.0525,
      amortizationMonths: 300,
      termMonths: 60,
      rateType: "FIXED",
    },
    income: {
      units: [
        makeUnit({ id: "unit-1", label: "Unit 1 (owner-occupied)", monthlyRent: 2_000, isOwnerOccupied: true }),
        makeUnit({ id: "unit-2", label: "Unit 2 (rented)", monthlyRent: 2_200, isOwnerOccupied: false }),
      ],
      otherMonthlyIncome: 0,
      vacancyRate: 0.04,
    },
    expenses: {
      propertyTax: 4_500,
      insurance: 1_800,
      utilities: 1_200,
      propertyManagementFee: 0,
      maintenanceReserve: 2_000,
      hoaCondoFees: 0,
      landscapingSnow: 600,
    },
    strategy: {
      isBrrrr: false,
      rehabBudget: 0,
      arv: 0,
      refinanceLtv: 0.75,
    },
    assumptions: {
      appreciationRate: 0.02,
      holdingPeriodYears: 5,
      sellingCostRate: 0.05,
      marketCapRate: 0.05,
      conditionSeverity: 0,
    },
  };
}
