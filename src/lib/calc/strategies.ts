import { calculateCmhcPremium, calculateLoanToValue, calculateMonthlyMortgagePayment, calculateMortgageAmount } from "./mortgage";
import { calculateLandTransferTax } from "./land-transfer-tax";
import type { ProvinceCode } from "./types";

/**
 * House-hack effective housing cost = owner's share of total debt service +
 * owner's share of operating expenses − rental income collected from the
 * other (rented) units. `ownerShare` is a fraction (e.g. 1 unit of 4 => 0.25)
 * — how that share is derived (unit count, sqft, etc.) is the caller's call.
 */
export function calculateHouseHackEffectiveHousingCost(
  annualDebtService: number,
  operatingExpensesTotal: number,
  ownerShare: number,
  rentalIncomeFromOtherUnits: number
): number {
  return ownerShare * (annualDebtService + operatingExpensesTotal) - rentalIncomeFromOtherUnits;
}

export interface BrrrrRefinanceTestResult {
  refinanceProceeds: number;
  allInCost: number;
  /** Capital still tied up in the deal after refinancing. Negative means the refinance pulled out MORE cash than was put in. */
  capitalLeftInDeal: number;
  /** Fraction of all-in cost recovered via the refinance. */
  percentCapitalReturned: number;
  /** True if the refinance returns 100% (or more) of the capital invested. */
  returnsAllCapital: boolean;
}

/**
 * BRRRR refinance test, exactly per PRD §7.2: "New appraised value (ARV) ×
 * refinance LTV % vs. all-in cost (purchase + rehab + holding costs)."
 * `allInCost` is the investor's total capital deployed into the deal — the
 * refinance replaces whatever financed it, so no separate "existing loan
 * payoff" term belongs in this formula; the comparison is refinance
 * proceeds directly against all-in cost.
 */
export function calculateBrrrrRefinanceTest(arv: number, refinanceLtv: number, allInCost: number): BrrrrRefinanceTestResult {
  const refinanceProceeds = arv * refinanceLtv;
  const capitalLeftInDeal = allInCost - refinanceProceeds;

  return {
    refinanceProceeds,
    allInCost,
    capitalLeftInDeal,
    percentCapitalReturned: refinanceProceeds / allInCost,
    returnsAllCapital: capitalLeftInDeal <= 0,
  };
}

export interface MaxOfferPriceInput {
  /** Target cash-on-cash return, as a fraction (e.g. 0.08 for "8%"). */
  targetCashOnCash: number;
  /**
   * NOI is treated as independent of purchase price (rent and operating
   * expenses are set by the market/property, not by what you paid) — the
   * standard simplifying assumption for a max-offer-price tool.
   */
  noi: number;
  downPaymentRate: number;
  interestRate: number;
  amortizationMonths: number;
  isCmhcInsured: boolean;
  /** If false, the CMHC premium is assumed paid up front and counted as cash invested. */
  cmhcPremiumFinanced: boolean;
  /** Fixed closing costs independent of price (legal, inspection, appraisal). */
  closingCosts: number;
  province: ProvinceCode;
  municipality?: "Toronto";
  unitCount: number;
  isFirstTimeBuyer: boolean;
  rehabBudget?: number;
  priceSearchBounds?: { min: number; max: number };
}

function cashOnCashAtPrice(price: number, params: MaxOfferPriceInput): number {
  const downPayment = price * params.downPaymentRate;
  const baseMortgage = calculateMortgageAmount(price, downPayment);
  const ltv = calculateLoanToValue(baseMortgage, price);

  const cmhcPremium = params.isCmhcInsured ? calculateCmhcPremium(baseMortgage, ltv) : 0;
  const mortgageAmount =
    params.isCmhcInsured && params.cmhcPremiumFinanced ? baseMortgage + cmhcPremium : baseMortgage;

  const monthlyPayment = calculateMonthlyMortgagePayment(mortgageAmount, params.interestRate, params.amortizationMonths);
  const annualDebtService = monthlyPayment * 12;
  const cashFlow = params.noi - annualDebtService;

  const ltt = calculateLandTransferTax({
    purchasePrice: price,
    province: params.province,
    municipality: params.municipality,
    unitCount: params.unitCount,
    isFirstTimeBuyer: params.isFirstTimeBuyer,
  }).netTax;

  const cmhcCashCost = params.isCmhcInsured && !params.cmhcPremiumFinanced ? cmhcPremium : 0;
  const totalCashInvested = downPayment + params.closingCosts + ltt + cmhcCashCost + (params.rehabBudget ?? 0);

  return cashFlow / totalCashInvested;
}

/**
 * Reverse-solves purchase price for a target cash-on-cash return (PRD §7.2:
 * "what price gets me to 8% cash-on-cash"). Cash-on-cash is strictly
 * decreasing in price under a fixed down-payment-rate assumption (NOI is
 * flat, debt service and cash invested both rise with price), so bisection
 * converges reliably to the unique max offer price.
 */
export function calculateMaxOfferPrice(params: MaxOfferPriceInput): number {
  let lo = params.priceSearchBounds?.min ?? 1;
  let hi = params.priceSearchBounds?.max ?? 50_000_000;

  const cocAtLo = cashOnCashAtPrice(lo, params);
  const cocAtHi = cashOnCashAtPrice(hi, params);

  if (cocAtLo < params.targetCashOnCash) {
    throw new Error(
      "calculateMaxOfferPrice: even the lowest price in the search range doesn't reach the target cash-on-cash — check inputs or widen priceSearchBounds.min"
    );
  }
  if (cocAtHi > params.targetCashOnCash) {
    throw new Error(
      "calculateMaxOfferPrice: even the highest price in the search range still exceeds the target cash-on-cash — widen priceSearchBounds.max"
    );
  }

  for (let i = 0; i < 100; i++) {
    if (hi - lo < 1) return (lo + hi) / 2; // converged to within $1
    const mid = (lo + hi) / 2;
    const coc = cashOnCashAtPrice(mid, params);
    if (coc > params.targetCashOnCash) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return (lo + hi) / 2;
}
