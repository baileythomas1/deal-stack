import { describe, expect, it } from "vitest";
import {
  calculateCmhcMinimumDownPayment,
  calculateCmhcPremium,
  calculateDownPayment,
  calculateDSCR,
  calculateLoanToValue,
  calculateMonthlyMortgagePayment,
  calculateMortgageAmount,
  calculatePayoffComparison,
  checkCmhcEligibility,
  generateAmortizationSchedule,
  generateAmortizationScheduleWithFixedPayment,
  getCmhcPremiumRate,
  getDscrRating,
  semiAnnualToMonthlyRate,
  sumPrincipalPaid,
} from "./mortgage";

describe("calculateDownPayment", () => {
  it("multiplies price by rate", () => {
    expect(calculateDownPayment(500_000, 0.2)).toBe(100_000);
  });
});

describe("calculateMortgageAmount", () => {
  it("subtracts down payment from price when premium isn't financed", () => {
    expect(calculateMortgageAmount(500_000, 100_000)).toBe(400_000);
  });

  it("adds the CMHC premium back in when financed into the mortgage", () => {
    // $400k price, 5% down ($20k) -> $380k base loan, insured, premium financed.
    const base = calculateMortgageAmount(400_000, 20_000);
    expect(base).toBe(380_000);
    const financed = calculateMortgageAmount(400_000, 20_000, 15_200, true);
    expect(financed).toBe(395_200);
  });

  it("ignores the premium entirely when not financed (paid up front)", () => {
    expect(calculateMortgageAmount(400_000, 20_000, 15_200, false)).toBe(380_000);
  });
});

describe("calculateLoanToValue", () => {
  it("computes LTV as a fraction", () => {
    expect(calculateLoanToValue(380_000, 400_000)).toBeCloseTo(0.95, 10);
  });
});

describe("getCmhcPremiumRate", () => {
  it("picks the correct tier at exact boundaries", () => {
    expect(getCmhcPremiumRate(0.65)).toBeCloseTo(0.006, 10);
    expect(getCmhcPremiumRate(0.8)).toBeCloseTo(0.024, 10);
    expect(getCmhcPremiumRate(0.95)).toBeCloseTo(0.04, 10);
  });

  it("picks the next tier up just past a boundary", () => {
    expect(getCmhcPremiumRate(0.6501)).toBeCloseTo(0.017, 10);
    expect(getCmhcPremiumRate(0.8001)).toBeCloseTo(0.028, 10);
  });

  it("adds the extended-amortization surcharge", () => {
    expect(getCmhcPremiumRate(0.95, { extendedAmortization: true })).toBeCloseTo(0.042, 10);
  });

  it("throws above CMHC's max insurable LTV", () => {
    expect(() => getCmhcPremiumRate(0.96)).toThrow(/exceeds CMHC's maximum insurable LTV/);
  });
});

describe("calculateCmhcPremium", () => {
  it("applies the tiered rate to the mortgage amount (95% LTV example)", () => {
    // $400k price, 5% down -> $380k loan, LTV 95% -> 4.00% premium.
    const premium = calculateCmhcPremium(380_000, 400_000);
    expect(premium).toBeCloseTo(380_000 * 0.04, 6);
    expect(premium).toBeCloseTo(15_200, 6);
  });

  it("passes the extended-amortization surcharge through to the dollar premium (30yr insured, first-time-buyer/new-build case)", () => {
    // Same $380k/$400k/95% LTV deal as above, but on a 30-year insured
    // amortization: 4.00% base + 0.20% surcharge = 4.20%.
    const standard = calculateCmhcPremium(380_000, 400_000);
    const extended = calculateCmhcPremium(380_000, 400_000, { extendedAmortization: true });
    expect(extended).toBeCloseTo(380_000 * 0.042, 6);
    expect(extended).toBeCloseTo(15_960, 6);
    expect(extended - standard).toBeCloseTo(380_000 * 0.002, 6); // the surcharge alone
  });

  it("throws at or above the $1.5M insurable price cap, regardless of how low the LTV is", () => {
    // $1.5M price, 30% down -> $1.05M loan, LTV only 70% — would otherwise
    // price a valid-looking 1.70% premium if the price cap weren't enforced.
    expect(() => calculateCmhcPremium(1_050_000, 1_500_000)).toThrow(/insurable price cap/);
    expect(() => calculateCmhcPremium(1_000_000, 2_000_000)).toThrow(/insurable price cap/);
  });

  it("does not throw just under the price cap", () => {
    expect(() => calculateCmhcPremium(1_000_000, 1_499_999)).not.toThrow();
  });
});

describe("calculateCmhcMinimumDownPayment", () => {
  it("5% on the first $500,000", () => {
    expect(calculateCmhcMinimumDownPayment(400_000)).toBeCloseTo(20_000, 6);
  });

  it("5% on the first $500k + 10% on the portion above, up to the cap", () => {
    // 500,000 * 5% + (900,000 - 500,000) * 10% = 25,000 + 40,000 = 65,000
    expect(calculateCmhcMinimumDownPayment(900_000)).toBeCloseTo(65_000, 6);
  });

  it("throws at or above the price cap", () => {
    expect(() => calculateCmhcMinimumDownPayment(1_500_000)).toThrow(/insurable price cap/);
  });
});

describe("checkCmhcEligibility", () => {
  it("ineligible above the price cap, independent of down payment size", () => {
    const result = checkCmhcEligibility(1_600_000, 500_000);
    expect(result.eligible).toBe(false);
    expect(result.minimumDownPayment).toBeNull();
    expect(result.reasons[0]).toMatch(/insurable price cap/);
  });

  it("ineligible when down payment is below the tiered minimum", () => {
    // $900k requires $65,000 minimum; offering only $50,000.
    const result = checkCmhcEligibility(900_000, 50_000);
    expect(result.eligible).toBe(false);
    expect(result.minimumDownPayment).toBeCloseTo(65_000, 6);
    expect(result.reasons.some((r) => r.includes("below the required minimum"))).toBe(true);
  });

  it("eligible when price and down payment both clear the bar", () => {
    const result = checkCmhcEligibility(400_000, 20_000);
    expect(result.eligible).toBe(true);
    expect(result.reasons).toHaveLength(0);
    expect(result.minimumDownPayment).toBeCloseTo(20_000, 6);
  });

  it("exactly meeting the minimum down payment is eligible (not below it)", () => {
    const result = checkCmhcEligibility(400_000, 20_000);
    expect(result.eligible).toBe(true);
  });
});

describe("semiAnnualToMonthlyRate", () => {
  it("matches independently-computed value for 5% nominal annual", () => {
    // (1.025)^(1/6) - 1, computed independently outside this module.
    expect(semiAnnualToMonthlyRate(0.05)).toBeCloseTo(0.0041239, 6);
  });

  it("is lower than naive r/12 monthly compounding (the US convention)", () => {
    expect(semiAnnualToMonthlyRate(0.05)).toBeLessThan(0.05 / 12);
  });
});

describe("calculateMonthlyMortgagePayment", () => {
  // Hand-verified: closed-form formula cross-checked against an independent
  // month-by-month amortization simulation outside this codebase — the
  // simulated balance hits exactly $0.00 after the full term using this
  // payment, for all three cases below.
  it("$300,000 @ 5%, 25yr (300mo) => $1,744.81/mo", () => {
    expect(calculateMonthlyMortgagePayment(300_000, 0.05, 300)).toBeCloseTo(1744.81, 2);
  });

  it("$500,000 @ 5.5%, 25yr (300mo) => $3,051.96/mo", () => {
    expect(calculateMonthlyMortgagePayment(500_000, 0.055, 300)).toBeCloseTo(3051.96, 2);
  });

  it("$400,000 @ 4.5%, 30yr (360mo) => $2,016.86/mo", () => {
    expect(calculateMonthlyMortgagePayment(400_000, 0.045, 360)).toBeCloseTo(2016.86, 2);
  });

  it("is materially lower than naive US-style monthly compounding for the same inputs", () => {
    const canadian = calculateMonthlyMortgagePayment(300_000, 0.05, 300);
    const usStyleRate = 0.05 / 12;
    const usStyleFactor = Math.pow(1 + usStyleRate, 300);
    const usStylePayment = (300_000 * (usStyleRate * usStyleFactor)) / (usStyleFactor - 1);
    expect(canadian).toBeLessThan(usStylePayment);
    expect(usStylePayment).toBeCloseTo(1753.77, 2);
  });

  it("falls back to straight-line principal when rate is 0", () => {
    expect(calculateMonthlyMortgagePayment(120_000, 0, 120)).toBe(1_000);
  });
});

describe("generateAmortizationSchedule", () => {
  it("fully amortizes to a zero balance over the full term", () => {
    const schedule = generateAmortizationSchedule(300_000, 0.05, 300);
    expect(schedule).toHaveLength(300);
    expect(schedule[299].balance).toBeCloseTo(0, 6);
  });

  it("each payment's interest + principal equals the fixed payment amount", () => {
    const payment = calculateMonthlyMortgagePayment(300_000, 0.05, 300);
    const schedule = generateAmortizationSchedule(300_000, 0.05, 300);
    for (const p of schedule.slice(0, -1)) {
      expect(p.interest + p.principal).toBeCloseTo(payment, 6);
    }
  });

  it("front-loads interest: first month's interest exceeds last month's", () => {
    const schedule = generateAmortizationSchedule(300_000, 0.05, 300);
    expect(schedule[0].interest).toBeGreaterThan(schedule[299].interest);
    expect(schedule[0].principal).toBeLessThan(schedule[299].principal);
  });

  it("supports generating just a term shorter than the full amortization", () => {
    const schedule = generateAmortizationSchedule(300_000, 0.05, 300, 60);
    expect(schedule).toHaveLength(60);
    expect(schedule[59].balance).toBeGreaterThan(0);
  });
});

describe("sumPrincipalPaid", () => {
  it("sums year-1 principal paydown from the schedule", () => {
    const schedule = generateAmortizationSchedule(300_000, 0.05, 300);
    const year1 = sumPrincipalPaid(schedule, 1, 12);
    // Year-1 principal paydown must be strictly less than 12 * average
    // principal-per-payment over the full term (front-loaded interest).
    const totalPrincipal = schedule.reduce((s, p) => s + p.principal, 0);
    expect(totalPrincipal).toBeCloseTo(300_000, 4);
    expect(year1).toBeGreaterThan(0);
    expect(year1).toBeLessThan(300_000 / 25); // less than a straight-line year's share
  });
});

describe("calculateDSCR + getDscrRating", () => {
  it("computes the ratio and rates it against lender thresholds", () => {
    expect(calculateDSCR(24_000, 24_000)).toBeCloseTo(1.0, 10);
    expect(getDscrRating(0.95)).toBe("red");
    expect(getDscrRating(1.0)).toBe("amber");
    expect(getDscrRating(1.2)).toBe("amber");
    expect(getDscrRating(1.25)).toBe("green");
    expect(getDscrRating(1.5)).toBe("green");
  });
});

describe("generateAmortizationScheduleWithFixedPayment", () => {
  it("at the exact standard payment, matches generateAmortizationSchedule's length and total interest", () => {
    // Hand-verified: feeding the formula-derived payment back in as a fixed
    // payment must reproduce the standard schedule exactly.
    const standardPayment = calculateMonthlyMortgagePayment(300_000, 0.05, 300);
    const standard = generateAmortizationSchedule(300_000, 0.05, 300);
    const fixed = generateAmortizationScheduleWithFixedPayment(300_000, 0.05, standardPayment);

    expect(fixed).toHaveLength(standard.length);
    const standardTotalInterest = standard.reduce((s, p) => s + p.interest, 0);
    const fixedTotalInterest = fixed.reduce((s, p) => s + p.interest, 0);
    expect(fixedTotalInterest).toBeCloseTo(standardTotalInterest, 2);
    expect(fixed[fixed.length - 1].balance).toBeCloseTo(0, 6);
  });

  it("a higher fixed payment pays off sooner, hand-verified against independent computation", () => {
    // Independently computed (separate script, not this codebase):
    // $300k @ 5%/25yr, base payment $1,744.81 + $300 extra => payoff in
    // 226 months (vs. 300 baseline), total interest $161,561.29.
    const standardPayment = calculateMonthlyMortgagePayment(300_000, 0.05, 300);
    const schedule = generateAmortizationScheduleWithFixedPayment(300_000, 0.05, standardPayment + 300);

    expect(schedule).toHaveLength(226);
    const totalInterest = schedule.reduce((s, p) => s + p.interest, 0);
    expect(totalInterest).toBeCloseTo(161_561.29, 1);
    expect(schedule[schedule.length - 1].balance).toBeCloseTo(0, 6);
  });

  it("throws if the payment doesn't cover the first month's interest", () => {
    // $300k @ 5% -> first month interest is ~$1,237; a $500 payment can't cover it.
    expect(() => generateAmortizationScheduleWithFixedPayment(300_000, 0.05, 500)).toThrow(/does not cover/);
  });

  it("throws if payoff would take longer than maxMonths", () => {
    const standardPayment = calculateMonthlyMortgagePayment(300_000, 0.05, 300);
    expect(() => generateAmortizationScheduleWithFixedPayment(300_000, 0.05, standardPayment, 100)).toThrow(/did not pay off within/);
  });
});

describe("calculatePayoffComparison", () => {
  // Hand-verified: $300k @ 5%/25yr, +$300/mo extra => 74 months saved,
  // $61,883.20 interest saved (independently computed, separate script).
  it("$300 extra/month on $300k @ 5%/25yr", () => {
    const result = calculatePayoffComparison(300_000, 0.05, 300, 300);

    expect(result.baselinePayoffMonths).toBe(300);
    expect(result.acceleratedPayoffMonths).toBe(226);
    expect(result.monthsSaved).toBe(74);
    expect(result.baselineTotalInterest).toBeCloseTo(223_444.49, 1);
    expect(result.acceleratedTotalInterest).toBeCloseTo(161_561.29, 1);
    expect(result.interestSaved).toBeCloseTo(61_883.20, 1);
  });

  it("zero extra payment produces zero savings", () => {
    const result = calculatePayoffComparison(300_000, 0.05, 300, 0);
    expect(result.monthsSaved).toBe(0);
    expect(result.interestSaved).toBeCloseTo(0, 6);
  });

  it("baseline total interest matches the total-payments-minus-principal identity", () => {
    const standardPayment = calculateMonthlyMortgagePayment(300_000, 0.05, 300);
    const result = calculatePayoffComparison(300_000, 0.05, 300, 0);
    expect(result.baselineTotalInterest).toBeCloseTo(300 * standardPayment - 300_000, 4);
  });
});
