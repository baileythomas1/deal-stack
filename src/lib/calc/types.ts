/**
 * Unit convention for this entire module: every rate/percentage parameter
 * (interest rate, vacancy rate, down payment rate, LTV, appreciation rate,
 * etc.) is a FRACTION in [0, 1] — 20% is 0.20, never 20. Dollar amounts are
 * plain numbers in CAD. This is deliberate and consistent everywhere to
 * eliminate the single most common bug class in financial calculators.
 */

/** Canadian province/territory postal abbreviation. Only "ON" has populated LTT tables today. */
export type ProvinceCode = "ON" | "BC" | "AB" | "QC" | "MB" | "SK" | "NS" | "NB" | "NL" | "PE" | "YT" | "NT" | "NU";

export interface MarginalBracket {
  /** Upper bound of this bracket in dollars, inclusive. `null` means "and up". */
  upTo: number | null;
  /** Marginal rate for income within this bracket, as a fraction (e.g. 0.02 = 2%). */
  rate: number;
}

export interface CmhcPremiumTier {
  /** Upper bound of loan-to-value this tier applies to, as a fraction (e.g. 0.65 = 65% LTV), inclusive. */
  maxLtv: number;
  /** Premium rate for this tier, as a fraction of the loan amount. */
  rate: number;
}

export interface AmortizationPayment {
  paymentNumber: number;
  interest: number;
  principal: number;
  payment: number;
  balance: number;
}
