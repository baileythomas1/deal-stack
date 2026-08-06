import {
  CMHC_EXTENDED_AMORTIZATION_SURCHARGE,
  CMHC_MAX_INSURABLE_LTV,
  CMHC_MAX_INSURABLE_PRICE,
  CMHC_MINIMUM_DOWN_PAYMENT_TIERS,
  CMHC_PREMIUM_RATE_TABLE,
  DSCR_THRESHOLDS,
} from "./constants";
import { calculateMarginalTax } from "./land-transfer-tax";
import type { AmortizationPayment } from "./types";

/** Down payment $ = purchase price × down payment rate (fraction). */
export function calculateDownPayment(purchasePrice: number, downPaymentRate: number): number {
  return purchasePrice * downPaymentRate;
}

/**
 * Mortgage amount = purchase price − down payment (+ CMHC premium, if the
 * loan is insured and the premium is financed into the mortgage rather than
 * paid up front).
 */
export function calculateMortgageAmount(
  purchasePrice: number,
  downPayment: number,
  cmhcPremium = 0,
  premiumFinanced = false
): number {
  const base = purchasePrice - downPayment;
  return premiumFinanced ? base + cmhcPremium : base;
}

/** Loan-to-value = mortgage amount ÷ purchase price, as a fraction. */
export function calculateLoanToValue(mortgageAmount: number, purchasePrice: number): number {
  return mortgageAmount / purchasePrice;
}

/**
 * Looks up the CMHC premium rate for a given LTV from the updatable rate
 * table (see `CMHC_PREMIUM_RATE_TABLE` in constants.ts). Returns the rate
 * for the lowest tier whose `maxLtv` is >= the given LTV. Throws if the LTV
 * exceeds what CMHC will insure.
 */
export function getCmhcPremiumRate(ltv: number, options: { extendedAmortization?: boolean } = {}): number {
  if (ltv > CMHC_MAX_INSURABLE_LTV) {
    throw new Error(`LTV of ${(ltv * 100).toFixed(2)}% exceeds CMHC's maximum insurable LTV of ${CMHC_MAX_INSURABLE_LTV * 100}%`);
  }
  const tier = CMHC_PREMIUM_RATE_TABLE.find((t) => ltv <= t.maxLtv);
  if (!tier) {
    throw new Error(`No CMHC premium tier found for LTV of ${(ltv * 100).toFixed(2)}%`);
  }
  return tier.rate + (options.extendedAmortization ? CMHC_EXTENDED_AMORTIZATION_SURCHARGE : 0);
}

/**
 * CMHC premium $ = mortgage amount × tiered rate for the loan's LTV.
 * Takes `purchasePrice` (not just LTV) so it can enforce CMHC's $1.5M
 * insurable price cap — a deal above the cap is uninsurable regardless of
 * how low the LTV is, and this throws rather than silently pricing a
 * premium that CMHC would never actually issue.
 */
export function calculateCmhcPremium(
  mortgageAmount: number,
  purchasePrice: number,
  options: { extendedAmortization?: boolean } = {}
): number {
  if (purchasePrice >= CMHC_MAX_INSURABLE_PRICE) {
    throw new Error(
      `Purchase price of $${purchasePrice.toLocaleString()} is at or above CMHC's $${CMHC_MAX_INSURABLE_PRICE.toLocaleString()} insurable price cap — this deal cannot be CMHC-insured regardless of LTV.`
    );
  }
  const ltv = calculateLoanToValue(mortgageAmount, purchasePrice);
  return mortgageAmount * getCmhcPremiumRate(ltv, options);
}

/**
 * Minimum down payment CMHC requires for an insured mortgage at this price:
 * 5% on the first $500,000, 10% on the portion from $500,000 up to the
 * $1,500,000 insurable price cap (see `CMHC_MINIMUM_DOWN_PAYMENT_TIERS`).
 * Throws above the price cap — there is no minimum down payment that makes
 * a deal above it CMHC-insurable.
 */
export function calculateCmhcMinimumDownPayment(purchasePrice: number): number {
  if (purchasePrice >= CMHC_MAX_INSURABLE_PRICE) {
    throw new Error(
      `Purchase price of $${purchasePrice.toLocaleString()} is at or above CMHC's $${CMHC_MAX_INSURABLE_PRICE.toLocaleString()} insurable price cap.`
    );
  }
  return calculateMarginalTax(purchasePrice, CMHC_MINIMUM_DOWN_PAYMENT_TIERS);
}

export interface CmhcEligibilityResult {
  eligible: boolean;
  /** Human-readable reasons the deal is ineligible; empty when `eligible` is true. */
  reasons: string[];
  /** `null` when the price alone already disqualifies the deal. */
  minimumDownPayment: number | null;
}

/**
 * Full CMHC insurability check for a proposed price + down payment: the
 * $1.5M price cap, the tiered minimum down payment, and the resulting max
 * insurable LTV. Returns a structured result instead of throwing, so a
 * caller (e.g. a form) can surface all applicable reasons at once rather
 * than handling one thrown error at a time.
 */
export function checkCmhcEligibility(purchasePrice: number, downPayment: number): CmhcEligibilityResult {
  if (purchasePrice >= CMHC_MAX_INSURABLE_PRICE) {
    return {
      eligible: false,
      reasons: [
        `Purchase price of $${purchasePrice.toLocaleString()} is at or above CMHC's $${CMHC_MAX_INSURABLE_PRICE.toLocaleString()} insurable price cap.`,
      ],
      minimumDownPayment: null,
    };
  }

  const reasons: string[] = [];
  const minimumDownPayment = calculateMarginalTax(purchasePrice, CMHC_MINIMUM_DOWN_PAYMENT_TIERS);

  if (downPayment < minimumDownPayment) {
    reasons.push(
      `Down payment of $${downPayment.toLocaleString()} is below the required minimum of $${minimumDownPayment.toLocaleString()}.`
    );
  }

  const ltv = calculateLoanToValue(purchasePrice - downPayment, purchasePrice);
  if (ltv > CMHC_MAX_INSURABLE_LTV) {
    reasons.push(
      `Resulting LTV of ${(ltv * 100).toFixed(2)}% exceeds CMHC's ${CMHC_MAX_INSURABLE_LTV * 100}% maximum insurable LTV.`
    );
  }

  return { eligible: reasons.length === 0, reasons, minimumDownPayment };
}

/**
 * Converts a nominal annual rate compounded semi-annually (the legally
 * mandated compounding frequency for Canadian mortgages, regardless of
 * payment frequency) into the equivalent effective monthly rate.
 *
 * i_monthly = (1 + r/2)^(1/6) - 1
 *
 * Using r/12 directly (simple monthly compounding, the US convention) is a
 * common and material error in US-built calculators — it understates the
 * true cost of a Canadian mortgage. See PRD §7.2.
 */
export function semiAnnualToMonthlyRate(annualInterestRate: number): number {
  return Math.pow(1 + annualInterestRate / 2, 1 / 6) - 1;
}

/**
 * Standard Canadian mortgage payment formula: fixed monthly payment that
 * fully amortizes `principal` over `amortizationMonths` at `annualInterestRate`
 * (nominal, semi-annual compounding).
 */
export function calculateMonthlyMortgagePayment(
  principal: number,
  annualInterestRate: number,
  amortizationMonths: number
): number {
  if (annualInterestRate === 0) return principal / amortizationMonths;
  const i = semiAnnualToMonthlyRate(annualInterestRate);
  const factor = Math.pow(1 + i, amortizationMonths);
  return (principal * (i * factor)) / (factor - 1);
}

/**
 * Full month-by-month amortization schedule. `numberOfPayments` lets a
 * caller generate just a term (e.g. a 5-year, 60-payment term inside a
 * 25-year amortization) rather than the whole amortization; it defaults to
 * the full amortization length.
 */
export function generateAmortizationSchedule(
  principal: number,
  annualInterestRate: number,
  amortizationMonths: number,
  numberOfPayments: number = amortizationMonths
): AmortizationPayment[] {
  const payment = calculateMonthlyMortgagePayment(principal, annualInterestRate, amortizationMonths);
  const i = annualInterestRate === 0 ? 0 : semiAnnualToMonthlyRate(annualInterestRate);

  const schedule: AmortizationPayment[] = [];
  let balance = principal;

  for (let n = 1; n <= numberOfPayments; n++) {
    const interest = balance * i;
    // Final payment pays off any residual balance exactly, absorbing rounding drift.
    const principalPortion = n === amortizationMonths ? balance : payment - interest;
    balance = Math.max(0, balance - principalPortion);
    schedule.push({
      paymentNumber: n,
      interest,
      principal: principalPortion,
      payment: interest + principalPortion,
      balance,
    });
  }

  return schedule;
}

/**
 * Amortization schedule under a FIXED monthly payment amount (base payment
 * + extra), rather than one derived from a target amortization length —
 * used for the Mortgage tab's payoff calculator ("what if I pay $X extra a
 * month"). Stops as soon as the balance is paid off, so the schedule length
 * itself is the payoff timeline. `maxMonths` is a safety cap; if
 * `monthlyPayment` doesn't even cover the first month's interest the loan
 * would never amortize, so this throws rather than looping forever.
 */
export function generateAmortizationScheduleWithFixedPayment(
  principal: number,
  annualInterestRate: number,
  monthlyPayment: number,
  maxMonths = 600
): AmortizationPayment[] {
  const i = annualInterestRate === 0 ? 0 : semiAnnualToMonthlyRate(annualInterestRate);

  const schedule: AmortizationPayment[] = [];
  let balance = principal;

  for (let n = 1; n <= maxMonths; n++) {
    const interest = balance * i;
    if (monthlyPayment <= interest) {
      throw new Error(
        `generateAmortizationScheduleWithFixedPayment: monthly payment of ${monthlyPayment} does not cover month ${n}'s interest of ${interest} — this loan would never amortize`
      );
    }
    const principalPortion = Math.min(monthlyPayment - interest, balance);
    balance -= principalPortion;
    schedule.push({
      paymentNumber: n,
      interest,
      principal: principalPortion,
      payment: interest + principalPortion,
      balance,
    });
    if (balance <= 0) break;
  }

  if (schedule[schedule.length - 1]?.balance > 0) {
    throw new Error(`generateAmortizationScheduleWithFixedPayment: did not pay off within ${maxMonths} months`);
  }

  return schedule;
}

export interface PayoffComparisonResult {
  baselinePayoffMonths: number;
  acceleratedPayoffMonths: number;
  monthsSaved: number;
  baselineTotalInterest: number;
  acceleratedTotalInterest: number;
  interestSaved: number;
}

/**
 * Compares the standard amortization payoff against paying `extraMonthlyPayment`
 * on top of the regular payment every month — the Mortgage tab's payoff
 * calculator (PRD §9).
 */
export function calculatePayoffComparison(
  principal: number,
  annualInterestRate: number,
  amortizationMonths: number,
  extraMonthlyPayment: number
): PayoffComparisonResult {
  const basePayment = calculateMonthlyMortgagePayment(principal, annualInterestRate, amortizationMonths);
  const baselineSchedule = generateAmortizationSchedule(principal, annualInterestRate, amortizationMonths);
  const acceleratedSchedule = generateAmortizationScheduleWithFixedPayment(
    principal,
    annualInterestRate,
    basePayment + extraMonthlyPayment
  );

  const baselineTotalInterest = baselineSchedule.reduce((sum, p) => sum + p.interest, 0);
  const acceleratedTotalInterest = acceleratedSchedule.reduce((sum, p) => sum + p.interest, 0);

  return {
    baselinePayoffMonths: baselineSchedule.length,
    acceleratedPayoffMonths: acceleratedSchedule.length,
    monthsSaved: baselineSchedule.length - acceleratedSchedule.length,
    baselineTotalInterest,
    acceleratedTotalInterest,
    interestSaved: baselineTotalInterest - acceleratedTotalInterest,
  };
}

/** Sum of the principal portion paid across a range of payments (e.g. year 1 = payments 1-12). */
export function sumPrincipalPaid(schedule: AmortizationPayment[], fromPayment: number, toPayment: number): number {
  return schedule
    .filter((p) => p.paymentNumber >= fromPayment && p.paymentNumber <= toPayment)
    .reduce((sum, p) => sum + p.principal, 0);
}

/** Debt Service Coverage Ratio = NOI ÷ annual debt service (principal + interest). */
export function calculateDSCR(noi: number, annualDebtService: number): number {
  return noi / annualDebtService;
}

export type DscrRating = "red" | "amber" | "green";

/** Lender-style DSCR rating: <1.0 red, 1.0-1.25 amber, >1.25 green (PRD §7.2). */
export function getDscrRating(dscr: number): DscrRating {
  if (dscr < DSCR_THRESHOLDS.red) return "red";
  if (dscr < DSCR_THRESHOLDS.amber) return "amber";
  return "green";
}
