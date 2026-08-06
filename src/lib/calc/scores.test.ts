import { describe, expect, it } from "vitest";
import { INVESTMENT_SCORE_WEIGHTS, RISK_SCORE_WEIGHTS } from "./constants";
import { calculateInvestmentScore, calculateRiskScore } from "./scores";

describe("score weight constants", () => {
  it("Investment Score weights sum to exactly 100", () => {
    const sum = Object.values(INVESTMENT_SCORE_WEIGHTS).reduce((s, w) => s + w, 0);
    expect(sum).toBe(100);
  });

  it("Risk Score weights sum to exactly 100", () => {
    const sum = Object.values(RISK_SCORE_WEIGHTS).reduce((s, w) => s + w, 0);
    expect(sum).toBe(100);
  });
});

describe("calculateInvestmentScore", () => {
  it("every component at its floor => score of exactly 0", () => {
    const result = calculateInvestmentScore({
      cashOnCash: 0,
      dscr: 0.8,
      capRateSpreadVsMarket: -0.02,
      appreciationRate: 0,
    });
    expect(result.score).toBe(0);
  });

  it("every component at its ceiling => score of exactly 100", () => {
    const result = calculateInvestmentScore({
      cashOnCash: 0.12,
      dscr: 1.5,
      capRateSpreadVsMarket: 0.02,
      appreciationRate: 0.06,
    });
    expect(result.score).toBe(100);
  });

  // Hand-verified: every input at the exact midpoint of its normalization
  // range normalizes to 50, and since the weights sum to 100, a uniform
  // 50 on every component must produce a composite score of exactly 50
  // (50 * 35/100 + 50 * 30/100 + 50 * 20/100 + 50 * 15/100 = 17.5+15+10+7.5 = 50).
  it("every component at its midpoint => score of exactly 50", () => {
    const result = calculateInvestmentScore({
      cashOnCash: 0.06,
      dscr: 1.15,
      capRateSpreadVsMarket: 0,
      appreciationRate: 0.03,
    });
    expect(result.score).toBeCloseTo(50, 8);
    expect(result.components.cashOnCash.contribution).toBeCloseTo(17.5, 8);
    expect(result.components.dscr.contribution).toBeCloseTo(15, 8);
    expect(result.components.capRateVsMarket.contribution).toBeCloseTo(10, 8);
    expect(result.components.appreciationContext.contribution).toBeCloseTo(7.5, 8);
  });

  it("clamps values beyond the normalization range instead of exceeding 0-100", () => {
    const result = calculateInvestmentScore({
      cashOnCash: 0.5, // way above the 12% ceiling
      dscr: -5, // way below the 0.8 floor
      capRateSpreadVsMarket: 1, // way above the 2pp ceiling
      appreciationRate: -1, // way below the 0% floor
    });
    expect(result.components.cashOnCash.normalized).toBe(100);
    expect(result.components.dscr.normalized).toBe(0);
    expect(result.components.capRateVsMarket.normalized).toBe(100);
    expect(result.components.appreciationContext.normalized).toBe(0);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("a stronger deal always scores higher than a weaker one, all else equal", () => {
    const weak = calculateInvestmentScore({ cashOnCash: 0.01, dscr: 0.9, capRateSpreadVsMarket: -0.01, appreciationRate: 0.01 });
    const strong = calculateInvestmentScore({ cashOnCash: 0.1, dscr: 1.4, capRateSpreadVsMarket: 0.015, appreciationRate: 0.05 });
    expect(strong.score).toBeGreaterThan(weak.score);
  });
});

describe("calculateRiskScore", () => {
  it("every component at its floor => risk score of exactly 0 (safest)", () => {
    const result = calculateRiskScore({
      vacancySensitivity: 0,
      rateResetExposure: 0,
      singleTenantConcentration: 0,
      deferredMaintenance: 0,
    });
    expect(result.score).toBe(0);
  });

  it("every component at its ceiling => risk score of exactly 100 (riskiest)", () => {
    const result = calculateRiskScore({
      vacancySensitivity: 0.5,
      rateResetExposure: 1,
      singleTenantConcentration: 1,
      deferredMaintenance: 1,
    });
    expect(result.score).toBe(100);
  });

  // Hand-verified the same way as the Investment Score midpoint test:
  // 50 * 30/100 + 50 * 25/100 + 50 * 25/100 + 50 * 20/100 = 15+12.5+12.5+10 = 50.
  it("every component at its midpoint => risk score of exactly 50", () => {
    const result = calculateRiskScore({
      vacancySensitivity: 0.25,
      rateResetExposure: 0.5,
      singleTenantConcentration: 0.5,
      deferredMaintenance: 0.5,
    });
    expect(result.score).toBeCloseTo(50, 8);
  });

  it("a single-unit rental (100% vacancy sensitivity, single tenant) scores riskier than a diversified multiplex", () => {
    const singleUnit = calculateRiskScore({
      vacancySensitivity: 0.5,
      rateResetExposure: 0,
      singleTenantConcentration: 1,
      deferredMaintenance: 0,
    });
    const diversified = calculateRiskScore({
      vacancySensitivity: 0.1,
      rateResetExposure: 0,
      singleTenantConcentration: 0.25,
      deferredMaintenance: 0,
    });
    expect(singleUnit.score).toBeGreaterThan(diversified.score);
  });
});
