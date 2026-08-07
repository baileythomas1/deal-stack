import { describe, expect, it } from "vitest";
import {
  calculateMaxGuidelineRent,
  getOntarioRentIncreaseGuideline,
  isRentIncreaseAboveGuideline,
  isRentIncreaseTimingValid,
  nextEligibleRentIncreaseDate,
} from "./rent-increase";

describe("getOntarioRentIncreaseGuideline", () => {
  it("returns the exact rate for a known year (2024)", () => {
    const result = getOntarioRentIncreaseGuideline(2024);
    expect(result).toEqual({ rate: 0.025, year: 2024, isFallback: false });
  });

  it("returns the exact confirmed rate for 2026 — lowered from 2025's 2.5% to 2.1%, not a repeat", () => {
    const result = getOntarioRentIncreaseGuideline(2026);
    expect(result).toEqual({ rate: 0.021, year: 2026, isFallback: false });
  });

  it("falls back to the most recent known year for an unconfirmed year, and flags it", () => {
    const result = getOntarioRentIncreaseGuideline(2099);
    expect(result.year).toBe(2026);
    expect(result.rate).toBe(0.021);
    expect(result.isFallback).toBe(true);
  });
});

describe("calculateMaxGuidelineRent", () => {
  it("$2,000 rent @ 2.5% guideline (2025) => $2,050 max", () => {
    expect(calculateMaxGuidelineRent(2_000, 0.025)).toBeCloseTo(2_050, 6);
  });

  it("$2,000 rent @ 2.1% guideline (2026) => $2,042 max, NOT $2,050", () => {
    expect(calculateMaxGuidelineRent(2_000, 0.021)).toBe(2_042);
  });

  it("regression: 2000 * 1.021 is 2041.9999999999998 in raw IEEE 754 — must round to the cent, not return the raw float", () => {
    const rawFloat = 2_000 * (1 + 0.021);
    expect(rawFloat).not.toBe(2_042); // confirms the trap actually exists at this input
    expect(calculateMaxGuidelineRent(2_000, 0.021)).toBe(2_042); // confirms the function avoids it
  });
});

describe("isRentIncreaseAboveGuideline", () => {
  it("exactly at the 2025 guideline cap ($2,050 @ 2.5%) is NOT above it", () => {
    expect(isRentIncreaseAboveGuideline(2_000, 2_050, 0.025)).toBe(false);
  });

  it("one cent over the 2025 cap IS above it", () => {
    expect(isRentIncreaseAboveGuideline(2_000, 2_050.01, 0.025)).toBe(true);
  });

  it("exactly at the 2026 guideline cap ($2,042 @ 2.1%) is NOT above it", () => {
    expect(isRentIncreaseAboveGuideline(2_000, 2_042, 0.021)).toBe(false);
  });

  it("$2,050 is fine under the 2025 rate but IS above the 2026 rate — the year actually matters", () => {
    expect(isRentIncreaseAboveGuideline(2_000, 2_050, 0.025)).toBe(false);
    expect(isRentIncreaseAboveGuideline(2_000, 2_050, 0.021)).toBe(true);
  });

  it("a decrease or unchanged rent is never above guideline", () => {
    expect(isRentIncreaseAboveGuideline(2_000, 1_900, 0.025)).toBe(false);
    expect(isRentIncreaseAboveGuideline(2_000, 2_000, 0.025)).toBe(false);
  });
});

describe("isRentIncreaseTimingValid + nextEligibleRentIncreaseDate", () => {
  const lastIncrease = new Date("2025-03-15T00:00:00Z");

  it("exactly 12 months later is valid (inclusive boundary)", () => {
    expect(isRentIncreaseTimingValid(lastIncrease, new Date("2026-03-15T00:00:00Z"))).toBe(true);
  });

  it("one day short of 12 months is invalid", () => {
    expect(isRentIncreaseTimingValid(lastIncrease, new Date("2026-03-14T00:00:00Z"))).toBe(false);
  });

  it("well past 12 months is valid", () => {
    expect(isRentIncreaseTimingValid(lastIncrease, new Date("2026-06-01T00:00:00Z"))).toBe(true);
  });

  it("nextEligibleRentIncreaseDate matches the same 12-month boundary the validator uses", () => {
    const next = nextEligibleRentIncreaseDate(lastIncrease);
    expect(next.toISOString()).toBe("2026-03-15T00:00:00.000Z");
    expect(isRentIncreaseTimingValid(lastIncrease, next)).toBe(true);
  });
});
