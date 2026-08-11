import { describe, expect, it } from "vitest";
import { computeLiveGrossAnnualRent, resolveGrossAnnualRentAndVacancyLoss } from "./live-financials";

describe("computeLiveGrossAnnualRent", () => {
  it("returns null when there are no units at all", () => {
    expect(computeLiveGrossAnnualRent([])).toBeNull();
  });

  it("sums active-lease rent across units, annualized", () => {
    const units = [{ activeLeaseRentAmount: 1_800 }, { activeLeaseRentAmount: 2_000 }];
    expect(computeLiveGrossAnnualRent(units)).toBe((1_800 + 2_000) * 12);
  });

  it("treats a vacant unit (no active lease) as $0, not excluded", () => {
    const units = [{ activeLeaseRentAmount: 1_800 }, { activeLeaseRentAmount: null }];
    expect(computeLiveGrossAnnualRent(units)).toBe(1_800 * 12);
  });

  it("is 0 (not null) when units exist but none are leased", () => {
    const units = [{ activeLeaseRentAmount: null }, { activeLeaseRentAmount: null }];
    expect(computeLiveGrossAnnualRent(units)).toBe(0);
  });
});

describe("resolveGrossAnnualRentAndVacancyLoss", () => {
  it("prefers live rent when present, with zero vacancy loss (already reflected per-unit)", () => {
    const result = resolveGrossAnnualRentAndVacancyLoss(45_600, 50_000, 0.05);
    expect(result).toEqual({ grossAnnualRent: 45_600, vacancyLoss: 0, hasData: true });
  });

  it("falls back to the underwritten snapshot, applying the vacancy rate, when live is null", () => {
    const result = resolveGrossAnnualRentAndVacancyLoss(null, 50_000, 0.05);
    expect(result.grossAnnualRent).toBe(50_000);
    expect(result.vacancyLoss).toBeCloseTo(2_500, 6);
    expect(result.hasData).toBe(true);
  });

  it("treats live rent of exactly 0 as real data, not a fallback trigger", () => {
    const result = resolveGrossAnnualRentAndVacancyLoss(0, 50_000, 0.05);
    expect(result).toEqual({ grossAnnualRent: 0, vacancyLoss: 0, hasData: true });
  });

  it("has no data when neither live nor underwritten rent exists", () => {
    const result = resolveGrossAnnualRentAndVacancyLoss(null, null, null);
    expect(result).toEqual({ grossAnnualRent: 0, vacancyLoss: 0, hasData: false });
  });

  it("defaults a missing vacancy rate to 0 on the underwritten fallback path", () => {
    const result = resolveGrossAnnualRentAndVacancyLoss(null, 50_000, null);
    expect(result.vacancyLoss).toBe(0);
  });
});
