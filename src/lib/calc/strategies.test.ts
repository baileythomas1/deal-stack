import { describe, expect, it } from "vitest";
import {
  calculateBrrrrRefinanceTest,
  calculateHouseHackEffectiveHousingCost,
  calculateMaxOfferPrice,
} from "./strategies";

describe("calculateHouseHackEffectiveHousingCost", () => {
  it("owner's half-share of debt+opex minus the other unit's rent", () => {
    // 0.5 * (20,937.72 + 12,000) - 12,000 = 16,468.86 - 12,000 = 4,468.86
    const cost = calculateHouseHackEffectiveHousingCost(20_937.72, 12_000, 0.5, 12_000);
    expect(cost).toBeCloseTo(4_468.86, 2);
  });

  it("can go negative — the other units' rent more than covers the owner's share (gets paid to live there)", () => {
    // 0.25 * (20,937.72 + 12,000) - 27,000 = 8,234.43 - 27,000 = -18,765.57
    const cost = calculateHouseHackEffectiveHousingCost(20_937.72, 12_000, 0.25, 27_000);
    expect(cost).toBeCloseTo(-18_765.57, 2);
  });
});

describe("calculateBrrrrRefinanceTest", () => {
  it("partial capital return: some cash stays in the deal", () => {
    // ARV 350k * 75% LTV = 262,500 refi proceeds; all-in cost 255k
    // (200k purchase + 50k rehab + 5k holding) -> proceeds exceed cost here,
    // so use a lower ARV to get a genuine partial-return case.
    // ARV 300k * 75% LTV = 225,000 refi proceeds vs 255k all-in
    // -> 30,000 left in the deal, 88.24% returned.
    const result = calculateBrrrrRefinanceTest(300_000, 0.75, 255_000);
    expect(result.refinanceProceeds).toBeCloseTo(225_000, 6);
    expect(result.capitalLeftInDeal).toBeCloseTo(30_000, 6);
    expect(result.percentCapitalReturned).toBeCloseTo(225_000 / 255_000, 8);
    expect(result.returnsAllCapital).toBe(false);
  });

  it("full capital return: refinance pulls out more than the all-in cost", () => {
    // ARV 400k * 75% LTV = 300,000 refi proceeds vs all-in cost 255k
    // -> -45,000 left in the deal (pulled out extra cash beyond all-in cost).
    const result = calculateBrrrrRefinanceTest(400_000, 0.75, 255_000);
    expect(result.refinanceProceeds).toBeCloseTo(300_000, 6);
    expect(result.capitalLeftInDeal).toBeCloseTo(-45_000, 6);
    expect(result.percentCapitalReturned).toBeGreaterThan(1);
    expect(result.returnsAllCapital).toBe(true);
  });

  it("exactly break-even counts as returning all capital", () => {
    // ARV 340k * 75% LTV = 255,000, exactly equal to the 255k all-in cost.
    const result = calculateBrrrrRefinanceTest(340_000, 0.75, 255_000);
    expect(result.capitalLeftInDeal).toBeCloseTo(0, 6);
    expect(result.returnsAllCapital).toBe(true);
  });
});

describe("calculateMaxOfferPrice", () => {
  const baseParams = {
    noi: 22_800,
    downPaymentRate: 0.2,
    interestRate: 0.05,
    amortizationMonths: 300,
    isCmhcInsured: false,
    cmhcPremiumFinanced: false,
    closingCosts: 5_000,
    province: "ON" as const,
    unitCount: 2,
    isFirstTimeBuyer: false,
  };

  // Hand-verified independently: at a $400,000 price with these exact
  // inputs, cash-on-cash works out to ~0.5212% (mortgage $320k @ 5%/25yr,
  // LTT via the Ontario bracket table, $5k closing costs). Feeding that
  // number back in as the target must reverse-solve back to ~$400,000.
  it("reverse-solves back to the price a known cash-on-cash was computed at", () => {
    const target = 0.005212278005907823;
    const maxOffer = calculateMaxOfferPrice({ ...baseParams, targetCashOnCash: target });
    expect(maxOffer).toBeCloseTo(400_000, -1); // within $1 (bisection convergence tolerance)
  });

  it("a higher cash-on-cash target requires a lower max offer price", () => {
    const lowTarget = calculateMaxOfferPrice({ ...baseParams, targetCashOnCash: 0.02 });
    const highTarget = calculateMaxOfferPrice({ ...baseParams, targetCashOnCash: 0.08 });
    expect(highTarget).toBeLessThan(lowTarget);
  });

  it("the solved price actually achieves (within tolerance) the requested cash-on-cash", () => {
    // Re-derive cash-on-cash at the solved price using the same building
    // blocks the rest of the suite already hand-verified independently.
    const target = 0.03;
    const price = calculateMaxOfferPrice({ ...baseParams, targetCashOnCash: target });

    const downPayment = price * baseParams.downPaymentRate;
    const mortgageAmount = price - downPayment;
    // i = (1+0.05/2)^(1/6)-1, verified in mortgage.test.ts
    const i = Math.pow(1.025, 1 / 6) - 1;
    const factor = Math.pow(1 + i, 300);
    const monthlyPayment = (mortgageAmount * (i * factor)) / (factor - 1);
    const annualDebtService = monthlyPayment * 12;
    const cashFlow = baseParams.noi - annualDebtService;

    // Ontario LTT, no rebate (not first-time buyer)
    const brackets = [
      { upTo: 55_000, rate: 0.005 },
      { upTo: 250_000, rate: 0.01 },
      { upTo: 400_000, rate: 0.015 },
      { upTo: 2_000_000, rate: 0.02 },
      { upTo: Infinity, rate: 0.025 },
    ];
    let ltt = 0;
    let floor = 0;
    for (const b of brackets) {
      const cap = Math.min(price, b.upTo);
      if (cap > floor) ltt += (cap - floor) * b.rate;
      floor = cap;
      if (price <= b.upTo) break;
    }

    const totalCashInvested = downPayment + baseParams.closingCosts + ltt;
    const achievedCashOnCash = cashFlow / totalCashInvested;

    expect(achievedCashOnCash).toBeCloseTo(target, 3);
  });

  it("throws when the target is unreachable within the search bounds", () => {
    expect(() =>
      calculateMaxOfferPrice({ ...baseParams, targetCashOnCash: 5, priceSearchBounds: { min: 100_000, max: 200_000 } })
    ).toThrow(/lowest price/);
  });
});
