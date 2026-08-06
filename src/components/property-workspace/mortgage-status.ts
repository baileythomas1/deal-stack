import { generateAmortizationSchedule } from "@/lib/calc";
import type { MortgageViewModel } from "@/lib/properties/get-property";
import { addMonths, monthsElapsed } from "./mortgage-dates";

export interface MortgageStatus {
  monthsElapsed: number;
  monthsRemaining: number;
  outstandingBalance: number;
  renewalDate: Date;
  isPastMaturity: boolean;
}

/**
 * Shared "where is this mortgage right now" computation — used by both the
 * Overview tab (equity) and the Mortgage tab (remaining amortization,
 * renewal tracking), so it lives in one place. The balance comes straight
 * from `generateAmortizationSchedule` (the same calc engine function the
 * Deal Analyzer uses), not a separate reimplementation.
 */
export function computeMortgageStatus(mortgage: MortgageViewModel, asOf: Date = new Date()): MortgageStatus {
  const elapsed = Math.min(monthsElapsed(mortgage.startDate, asOf), mortgage.amortizationMonths);
  const schedule =
    elapsed > 0 ? generateAmortizationSchedule(mortgage.principal, mortgage.interestRate, mortgage.amortizationMonths, elapsed) : [];
  const outstandingBalance = schedule.length > 0 ? schedule[schedule.length - 1].balance : mortgage.principal;
  const renewalDate = addMonths(mortgage.startDate, mortgage.termMonths);

  return {
    monthsElapsed: elapsed,
    monthsRemaining: Math.max(0, mortgage.amortizationMonths - elapsed),
    outstandingBalance,
    renewalDate,
    isPastMaturity: asOf.getTime() > renewalDate.getTime(),
  };
}
