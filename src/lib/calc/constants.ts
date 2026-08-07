import type { CmhcPremiumTier, MarginalBracket, ProvinceCode } from "./types";

/**
 * CMHC mortgage loan insurance premium schedule, as a percentage of the loan
 * amount, tiered by loan-to-value (LTV). This is CMHC's long-standing
 * standard rate card for owner-occupied purchases with a standard (<=25yr)
 * amortization. It is isolated here as a single, updatable table — verify
 * against the current published CMHC rate card (canada.ca) before relying on
 * this in production; premiums are stable but can change.
 *
 * Source shape: https://www.cmhc-schl.gc.ca (CMHC Mortgage Loan Insurance Premiums)
 */
export const CMHC_PREMIUM_RATE_TABLE: CmhcPremiumTier[] = [
  { maxLtv: 0.65, rate: 0.006 },
  { maxLtv: 0.75, rate: 0.017 },
  { maxLtv: 0.8, rate: 0.024 },
  { maxLtv: 0.85, rate: 0.028 },
  { maxLtv: 0.9, rate: 0.031 },
  { maxLtv: 0.95, rate: 0.04 },
];

/** Surcharge added to the base CMHC rate when amortization exceeds 25 years. */
export const CMHC_EXTENDED_AMORTIZATION_SURCHARGE = 0.002;

/** CMHC will not insure a mortgage above this loan-to-value (fraction). */
export const CMHC_MAX_INSURABLE_LTV = 0.95;

/** CMHC will not insure a purchase at or above this price, regardless of LTV. */
export const CMHC_MAX_INSURABLE_PRICE = 1_500_000;

/**
 * Minimum down payment CMHC requires for an insured (high-ratio) mortgage:
 * 5% on the portion of price up to $500,000, 10% on the portion from
 * $500,000 up to the $1,500,000 insurable price cap. Same marginal-bracket
 * shape as land transfer tax, reused via `calculateMarginalTax`.
 */
export const CMHC_MINIMUM_DOWN_PAYMENT_TIERS: MarginalBracket[] = [
  { upTo: 500_000, rate: 0.05 },
  { upTo: 1_500_000, rate: 0.1 },
];

/**
 * Land transfer tax marginal brackets, keyed by province. Only Ontario is
 * populated — DealStack's V1 launch depth is Ontario-only per the PRD.
 * Extend this table (and add the province to ProvinceCode) before relying on
 * LTT calculations for any other province; `calculateProvincialLtt` throws a
 * clear error for unpopulated provinces rather than silently returning 0.
 */
export const PROVINCIAL_LTT_BRACKETS: Partial<Record<ProvinceCode, MarginalBracket[]>> = {
  ON: [
    { upTo: 55_000, rate: 0.005 },
    { upTo: 250_000, rate: 0.01 },
    { upTo: 400_000, rate: 0.015 },
    { upTo: 2_000_000, rate: 0.02 },
    { upTo: null, rate: 0.025 },
  ],
};

/** Maximum provincial LTT rebate for a qualifying first-time buyer, by province. */
export const PROVINCIAL_FIRST_TIME_BUYER_REBATE_MAX: Partial<Record<ProvinceCode, number>> = {
  ON: 4_000,
};

/**
 * Toronto Municipal Land Transfer Tax (MLTT) brackets. Toronto is the only
 * Canadian municipality that levies its own LTT on top of the provincial tax.
 *
 * Properties containing one or two single-family residences (detached,
 * semi, duplex, or a single condo unit) get the extended bracket schedule
 * below. Properties with 3+ units (triplex/fourplex/5+) do NOT qualify for
 * the "1-2 residences" schedule and instead use the standard schedule,
 * which mirrors the provincial brackets with no >$2M tiers.
 */
export const TORONTO_MLTT_BRACKETS_ONE_OR_TWO_RESIDENCES: MarginalBracket[] = [
  { upTo: 55_000, rate: 0.005 },
  { upTo: 250_000, rate: 0.01 },
  { upTo: 400_000, rate: 0.015 },
  { upTo: 2_000_000, rate: 0.02 },
  { upTo: 3_000_000, rate: 0.025 },
  { upTo: 4_000_000, rate: 0.035 },
  { upTo: 5_000_000, rate: 0.045 },
  { upTo: 10_000_000, rate: 0.055 },
  { upTo: 20_000_000, rate: 0.065 },
  { upTo: null, rate: 0.075 },
];

/** Standard MLTT schedule for properties that don't qualify for the 1-2 residence schedule (e.g. 3+ unit multiplexes). */
export const TORONTO_MLTT_BRACKETS_STANDARD: MarginalBracket[] = [
  { upTo: 55_000, rate: 0.005 },
  { upTo: 250_000, rate: 0.01 },
  { upTo: 400_000, rate: 0.015 },
  { upTo: null, rate: 0.02 },
];

export const TORONTO_FIRST_TIME_BUYER_REBATE_MAX = 4_475;

/**
 * Investment Score weights (must sum to 100). Deliberately exported and
 * documented per PRD §7.2: "weighted composite... documented, not a mystery
 * number." Each sub-score is normalized to 0-100 before weighting.
 */
export const INVESTMENT_SCORE_WEIGHTS = {
  cashOnCash: 35,
  dscr: 30,
  capRateVsMarket: 20,
  appreciationContext: 15,
} as const;

/**
 * Risk Score weights (must sum to 100). Higher Risk Score = higher risk.
 * Each sub-score is normalized to 0-100 (0 = safest, 100 = riskiest) before
 * weighting, per PRD §7.2's four named risk components.
 */
export const RISK_SCORE_WEIGHTS = {
  vacancySensitivity: 30,
  rateResetExposure: 25,
  singleTenantConcentration: 25,
  deferredMaintenance: 20,
} as const;

/** DSCR rating thresholds, matching typical lender cutoffs (PRD §7.2). */
export const DSCR_THRESHOLDS = {
  red: 1.0,
  amber: 1.25,
} as const;

/**
 * Ontario's annual rent increase guideline — the maximum % a landlord can
 * raise rent for a sitting tenant without Landlord and Tenant Board
 * approval, published yearly by the Ontario government. Isolated here as
 * an updatable table, same as the CMHC premium schedule — verify against
 * the current posting at ontario.ca before relying on a given year's rate.
 * `getOntarioRentIncreaseGuideline` (rent-increase.ts) falls back to the
 * most recent known year (and says so) rather than guessing at an
 * unconfirmed figure for a year not listed here.
 */
export const ONTARIO_RENT_INCREASE_GUIDELINE_BY_YEAR: Record<number, number> = {
  2022: 0.012,
  2023: 0.025,
  2024: 0.025,
  2025: 0.025,
  // Lowered from 2025's 2.5% — confirmed, not a repeat of the prior year.
  2026: 0.021,
};
