/** Net present value of a series of cash flows at a given periodic discount rate. `cashFlows[0]` is period 0 (usually the initial outlay, negative). */
export function calculateNPV(rate: number, cashFlows: number[]): number {
  return cashFlows.reduce((sum, cf, t) => sum + cf / Math.pow(1 + rate, t), 0);
}

export interface IrrOptions {
  lowerBound?: number;
  upperBound?: number;
  tolerance?: number;
  maxIterations?: number;
}

/**
 * Internal Rate of Return via bisection on NPV(rate) = 0. Bisection (rather
 * than Newton-Raphson) is used deliberately: it's guaranteed to converge for
 * the standard real-estate cash flow shape (one negative outlay followed by
 * positive returns, including a final sale/refinance payoff) because NPV(rate)
 * is monotonically decreasing from +∞ down to `cashFlows[0]` over the search
 * range, so exactly one root exists (Descartes' rule of signs) and bisection
 * cannot diverge or overshoot the way Newton-Raphson can on this shape.
 *
 * `cashFlows[0]` is the initial investment (expected negative);
 * `cashFlows[1..n]` are subsequent periodic net cash flows, with any
 * sale/refinance proceeds included in the final period's value.
 */
export function calculateIRR(cashFlows: number[], options: IrrOptions = {}): number {
  const { lowerBound = -0.999999, upperBound = 100, tolerance = 1e-9, maxIterations = 200 } = options;

  let lo = lowerBound;
  let hi = upperBound;
  let npvLo = calculateNPV(lo, cashFlows);
  const npvHi = calculateNPV(hi, cashFlows);

  if (Math.sign(npvLo) === Math.sign(npvHi)) {
    throw new Error(
      "calculateIRR: no sign change in NPV across the search bounds — cash flows must include both an outflow and a later inflow"
    );
  }

  for (let i = 0; i < maxIterations; i++) {
    const mid = (lo + hi) / 2;
    const npvMid = calculateNPV(mid, cashFlows);
    if (Math.abs(npvMid) < tolerance) return mid;
    if (Math.sign(npvMid) === Math.sign(npvLo)) {
      lo = mid;
      npvLo = npvMid;
    } else {
      hi = mid;
    }
  }

  return (lo + hi) / 2;
}

/** ROI (Year 1) = (cash flow + principal paydown + appreciation) ÷ total cash invested, as a fraction. */
export function calculateROIYear1(
  yearOneCashFlow: number,
  yearOnePrincipalPaydown: number,
  yearOneAppreciation: number,
  totalCashInvested: number
): number {
  return (yearOneCashFlow + yearOnePrincipalPaydown + yearOneAppreciation) / totalCashInvested;
}

/**
 * Equity growth over a holding period = principal paydown (summed from the
 * amortization schedule, passed in by the caller) + appreciation, where
 * appreciation compounds annually at a user-set rate (PRD §7.2 calls for a
 * "0% / 2% / 4%" toggle since it's the most-abused assumption in real
 * estate math — pass 0 to model the conservative case).
 */
export function calculateEquityGrowth(
  purchasePrice: number,
  annualAppreciationRate: number,
  years: number,
  principalPaidToDate: number
): { appreciation: number; principalPaydown: number; totalEquityGrowth: number } {
  const appreciation = purchasePrice * (Math.pow(1 + annualAppreciationRate, years) - 1);
  return {
    appreciation,
    principalPaydown: principalPaidToDate,
    totalEquityGrowth: appreciation + principalPaidToDate,
  };
}
