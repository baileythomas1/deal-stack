import { describe, expect, it } from "vitest";
import { calculateEquityGrowth, calculateIRR, calculateNPV, calculateROIYear1 } from "./returns";

describe("calculateNPV", () => {
  it("discounts each future cash flow by (1+rate)^t", () => {
    // -1000 today + 1100 in 1 year, at 10% discount => NPV = 0
    expect(calculateNPV(0.1, [-1000, 1100])).toBeCloseTo(0, 8);
  });

  it("period-0 cash flow is undiscounted", () => {
    expect(calculateNPV(0.5, [500])).toBe(500);
  });
});

describe("calculateIRR", () => {
  // Hand-verified: 1000 * 1.1^3 = 1331 exactly, so IRR must be exactly 10%.
  it("[-1000, 0, 0, 1331] => exactly 10%", () => {
    expect(calculateIRR([-1000, 0, 0, 1331])).toBeCloseTo(0.1, 8);
  });

  // Hand-verified: this is a "10% bond" cash flow shape (100 coupon on a
  // 1000 face value for 2 years, then principal + final coupon), whose IRR
  // is exactly 10% (NPV at 10%: -1000 + 100/1.1 + 100/1.21 + 1100/1.331 = 0).
  it("[-1000, 100, 100, 1100] => exactly 10%", () => {
    expect(calculateIRR([-1000, 100, 100, 1100])).toBeCloseTo(0.1, 8);
  });

  it("single-period [-1000, 1200] => exactly 20%", () => {
    expect(calculateIRR([-1000, 1200])).toBeCloseTo(0.2, 8);
  });

  it("a losing investment produces a negative IRR", () => {
    const irr = calculateIRR([-1000, 200, 200, 200]);
    expect(irr).toBeLessThan(0);
    expect(calculateNPV(irr, [-1000, 200, 200, 200])).toBeCloseTo(0, 6);
  });

  it("the resulting rate always drives NPV to ~0, for an arbitrary realistic cash flow series", () => {
    const cashFlows = [-85_000, 1_862.28, 1_862.28, 1_862.28, 1_862.28, 1_862.28 + 95_000];
    const irr = calculateIRR(cashFlows);
    expect(calculateNPV(irr, cashFlows)).toBeCloseTo(0, 6);
  });

  it("throws when there is no sign change (all-negative cash flows)", () => {
    expect(() => calculateIRR([-1000, -100, -100])).toThrow(/no sign change/);
  });
});

describe("calculateROIYear1", () => {
  it("sums cash flow + principal paydown + appreciation, over cash invested", () => {
    // (1,862.28 + 5,200 + 8,000) / 85,000 = 15,062.28 / 85,000
    const roi = calculateROIYear1(1_862.28, 5_200, 8_000, 85_000);
    expect(roi).toBeCloseTo(15_062.28 / 85_000, 8);
  });
});

describe("calculateEquityGrowth", () => {
  it("compounds appreciation annually and adds principal paydown", () => {
    // 1.02^5 = 1.1040808032 (hand-verified: 1.02^2=1.0404, ^4=1.0404^2=1.08243216, *1.02=1.1040808032)
    // 400,000 * (1.1040808032 - 1) = 400,000 * 0.1040808032 = 41,632.32128
    const result = calculateEquityGrowth(400_000, 0.02, 5, 20_000);
    const expectedAppreciation = 400_000 * (Math.pow(1.02, 5) - 1);
    expect(result.appreciation).toBeCloseTo(expectedAppreciation, 6);
    expect(result.appreciation).toBeCloseTo(41_632.32, 2);
    expect(result.principalPaydown).toBe(20_000);
    expect(result.totalEquityGrowth).toBeCloseTo(expectedAppreciation + 20_000, 6);
  });

  it("0% appreciation toggle yields growth from principal paydown alone", () => {
    const result = calculateEquityGrowth(400_000, 0, 5, 20_000);
    expect(result.appreciation).toBe(0);
    expect(result.totalEquityGrowth).toBe(20_000);
  });
});
