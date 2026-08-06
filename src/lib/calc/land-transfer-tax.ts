import {
  PROVINCIAL_FIRST_TIME_BUYER_REBATE_MAX,
  PROVINCIAL_LTT_BRACKETS,
  TORONTO_FIRST_TIME_BUYER_REBATE_MAX,
  TORONTO_MLTT_BRACKETS_ONE_OR_TWO_RESIDENCES,
  TORONTO_MLTT_BRACKETS_STANDARD,
} from "./constants";
import type { MarginalBracket, ProvinceCode } from "./types";

/** Generic marginal-bracket tax calculator: sums `rate × (amount within each bracket)`. */
export function calculateMarginalTax(amount: number, brackets: MarginalBracket[]): number {
  let tax = 0;
  let bracketFloor = 0;

  for (const bracket of brackets) {
    const bracketCap = bracket.upTo === null ? amount : Math.min(amount, bracket.upTo);
    if (bracketCap > bracketFloor) {
      tax += (bracketCap - bracketFloor) * bracket.rate;
    }
    bracketFloor = bracketCap;
    if (bracket.upTo !== null && amount <= bracket.upTo) break;
  }

  return tax;
}

/** Provincial land transfer tax before any rebate. Throws for provinces without a populated bracket table (V1 is Ontario-only). */
export function calculateProvincialLtt(purchasePrice: number, province: ProvinceCode): number {
  const brackets = PROVINCIAL_LTT_BRACKETS[province];
  if (!brackets) {
    throw new Error(`Land transfer tax brackets are not yet populated for province "${province}". DealStack V1 supports Ontario only.`);
  }
  return calculateMarginalTax(purchasePrice, brackets);
}

/**
 * Toronto Municipal Land Transfer Tax before any rebate. `unitCount`
 * determines the bracket schedule: properties with 1-2 units (SFH, semi,
 * duplex, or a single condo) qualify for the extended schedule with finer
 * tiers above $2M; 3+ unit properties (triplex/fourplex/5+) use the
 * standard schedule, which has no tiers above $2M (flat 2%).
 */
export function calculateTorontoMltt(purchasePrice: number, unitCount: number): number {
  const brackets = unitCount <= 2 ? TORONTO_MLTT_BRACKETS_ONE_OR_TWO_RESIDENCES : TORONTO_MLTT_BRACKETS_STANDARD;
  return calculateMarginalTax(purchasePrice, brackets);
}

/** Caps a first-time-buyer rebate at the tax actually owed (never negative, never more than the max). */
export function applyFirstTimeBuyerRebate(taxOwed: number, maxRebate: number): number {
  return Math.min(taxOwed, maxRebate);
}

export interface LandTransferTaxInput {
  purchasePrice: number;
  province: ProvinceCode;
  /** Pass "Toronto" to include the Toronto Municipal Land Transfer Tax; omit for anywhere else in the province. */
  municipality?: "Toronto";
  unitCount: number;
  isFirstTimeBuyer: boolean;
}

export interface LandTransferTaxResult {
  provincialTax: number;
  provincialRebate: number;
  municipalTax: number;
  municipalRebate: number;
  /** Total tax before any first-time-buyer rebate. */
  totalTaxBeforeRebate: number;
  totalRebate: number;
  /** Net land transfer tax owed after rebates. */
  netTax: number;
}

/**
 * Full land transfer tax calculation per PRD §7.2: provincial + municipal
 * (where applicable) − first-time-buyer rebate (if eligible).
 */
export function calculateLandTransferTax(input: LandTransferTaxInput): LandTransferTaxResult {
  const { purchasePrice, province, municipality, unitCount, isFirstTimeBuyer } = input;

  const provincialTax = calculateProvincialLtt(purchasePrice, province);
  const provincialRebateMax = PROVINCIAL_FIRST_TIME_BUYER_REBATE_MAX[province] ?? 0;
  const provincialRebate = isFirstTimeBuyer ? applyFirstTimeBuyerRebate(provincialTax, provincialRebateMax) : 0;

  const municipalTax = municipality === "Toronto" ? calculateTorontoMltt(purchasePrice, unitCount) : 0;
  const municipalRebate =
    municipality === "Toronto" && isFirstTimeBuyer
      ? applyFirstTimeBuyerRebate(municipalTax, TORONTO_FIRST_TIME_BUYER_REBATE_MAX)
      : 0;

  const totalTaxBeforeRebate = provincialTax + municipalTax;
  const totalRebate = provincialRebate + municipalRebate;

  return {
    provincialTax,
    provincialRebate,
    municipalTax,
    municipalRebate,
    totalTaxBeforeRebate,
    totalRebate,
    netTax: totalTaxBeforeRebate - totalRebate,
  };
}
