import { describe, expect, it } from "vitest";
import {
  applyFirstTimeBuyerRebate,
  calculateLandTransferTax,
  calculateMarginalTax,
  calculateProvincialLtt,
  calculateTorontoMltt,
} from "./land-transfer-tax";

describe("calculateMarginalTax", () => {
  it("applies each bracket's rate only to the portion of amount within it", () => {
    const brackets = [
      { upTo: 100, rate: 0.1 },
      { upTo: null, rate: 0.2 },
    ];
    // 100 * 0.1 + 50 * 0.2 = 10 + 10 = 20
    expect(calculateMarginalTax(150, brackets)).toBeCloseTo(20, 10);
  });

  it("returns 0 for amount 0", () => {
    expect(calculateMarginalTax(0, [{ upTo: null, rate: 0.1 }])).toBe(0);
  });
});

describe("calculateProvincialLtt (Ontario)", () => {
  // Hand-verified: 55k*0.5% + 195k*1% + 150k*1.5% + 200k*2% = 275+1950+2250+4000 = 8475
  it("$600,000 => $8,475", () => {
    expect(calculateProvincialLtt(600_000, "ON")).toBeCloseTo(8_475, 6);
  });

  it("stays within the first bracket for a low price", () => {
    // 40,000 * 0.5% = 200
    expect(calculateProvincialLtt(40_000, "ON")).toBeCloseTo(200, 6);
  });

  it("throws for a province without populated brackets", () => {
    expect(() => calculateProvincialLtt(500_000, "BC")).toThrow(/not yet populated/);
  });
});

describe("calculateTorontoMltt", () => {
  // Hand-verified against the extended (1-2 residence) bracket table.
  it("$2,500,000, 2 units => $48,975 (extended schedule)", () => {
    expect(calculateTorontoMltt(2_500_000, 2)).toBeCloseTo(48_975, 6);
  });

  it("$3,500,000, 1 unit => $78,975 (extended schedule)", () => {
    expect(calculateTorontoMltt(3_500_000, 1)).toBeCloseTo(78_975, 6);
  });

  // Hand-verified against the standard (3+ unit) bracket table, which has
  // no tiers above $2M and so is cheaper than the extended schedule at the
  // same price.
  it("$2,500,000, 4 units => $46,475 (standard schedule, no >$2M tiers)", () => {
    expect(calculateTorontoMltt(2_500_000, 4)).toBeCloseTo(46_475, 6);
  });

  it("standard and extended schedules agree below the $2M divergence point", () => {
    expect(calculateTorontoMltt(600_000, 2)).toBeCloseTo(calculateTorontoMltt(600_000, 4), 6);
    expect(calculateTorontoMltt(600_000, 2)).toBeCloseTo(8_475, 6); // same brackets as provincial ON below 2M
  });
});

describe("applyFirstTimeBuyerRebate", () => {
  it("caps the rebate at the max, not the full tax", () => {
    expect(applyFirstTimeBuyerRebate(8_475, 4_000)).toBe(4_000);
  });

  it("caps the rebate at the tax owed when tax is below the max", () => {
    expect(applyFirstTimeBuyerRebate(200, 4_000)).toBe(200);
  });
});

describe("calculateLandTransferTax (combined, orchestration)", () => {
  it("non-Toronto, non-first-time-buyer: provincial only, no rebate", () => {
    const result = calculateLandTransferTax({
      purchasePrice: 600_000,
      province: "ON",
      unitCount: 2,
      isFirstTimeBuyer: false,
    });
    expect(result.provincialTax).toBeCloseTo(8_475, 6);
    expect(result.municipalTax).toBe(0);
    expect(result.totalRebate).toBe(0);
    expect(result.netTax).toBeCloseTo(8_475, 6);
  });

  it("Toronto duplex, first-time buyer: both taxes, both rebates capped correctly", () => {
    const result = calculateLandTransferTax({
      purchasePrice: 600_000,
      province: "ON",
      municipality: "Toronto",
      unitCount: 2,
      isFirstTimeBuyer: true,
    });
    expect(result.provincialTax).toBeCloseTo(8_475, 6);
    expect(result.municipalTax).toBeCloseTo(8_475, 6);
    expect(result.provincialRebate).toBe(4_000); // capped, tax exceeds the max
    expect(result.municipalRebate).toBe(4_475); // capped, tax exceeds the max
    expect(result.totalTaxBeforeRebate).toBeCloseTo(16_950, 6);
    expect(result.totalRebate).toBe(8_475);
    expect(result.netTax).toBeCloseTo(8_475, 6);
  });

  it("Toronto, low price, first-time buyer: rebate fully offsets both taxes", () => {
    // $150,000: provincial = 55k*0.5%+95k*1% = 275+950 = 1225; municipal same.
    const result = calculateLandTransferTax({
      purchasePrice: 150_000,
      province: "ON",
      municipality: "Toronto",
      unitCount: 1,
      isFirstTimeBuyer: true,
    });
    expect(result.provincialTax).toBeCloseTo(1_225, 6);
    expect(result.municipalTax).toBeCloseTo(1_225, 6);
    expect(result.provincialRebate).toBeCloseTo(1_225, 6);
    expect(result.municipalRebate).toBeCloseTo(1_225, 6);
    expect(result.netTax).toBeCloseTo(0, 6);
  });

  it("Toronto fourplex uses the standard schedule via unitCount, not the extended one", () => {
    const result = calculateLandTransferTax({
      purchasePrice: 2_500_000,
      province: "ON",
      municipality: "Toronto",
      unitCount: 4,
      isFirstTimeBuyer: false,
    });
    expect(result.municipalTax).toBeCloseTo(46_475, 6);
  });
});
