import { INVESTMENT_SCORE_WEIGHTS, RISK_SCORE_WEIGHTS } from "./constants";

/** Clamps `value` to [min, max]. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Linearly maps `value` from [rangeMin, rangeMax] onto [0, 100], clamped at both ends. */
function normalizeLinear(value: number, rangeMin: number, rangeMax: number): number {
  const t = (value - rangeMin) / (rangeMax - rangeMin);
  return clamp(t * 100, 0, 100);
}

export interface InvestmentScoreInput {
  cashOnCash: number;
  dscr: number;
  /** Subject property's cap rate minus the comparable market cap rate (fraction, e.g. +0.01 = 1pp above market). */
  capRateSpreadVsMarket: number;
  /** Assumed/comp-market annual appreciation rate (fraction). */
  appreciationRate: number;
}

export interface ScoreBreakdown {
  score: number;
  components: Record<string, { raw: number; normalized: number; weight: number; contribution: number }>;
}

/**
 * Investment Score (0-100): a weighted composite of cash-on-cash, DSCR, cap
 * rate vs. market comps, and appreciation context (PRD §7.2). Each component
 * is normalized to 0-100 on a documented, fixed scale before weighting —
 * every number here is inspectable, nothing is a hidden model.
 *
 * Normalization ranges (deliberately conservative, easy to retune):
 *  - cashOnCash:            0% -> 0 pts,  12%+ -> 100 pts
 *  - dscr:                  0.8 -> 0 pts, 1.5+ -> 100 pts (spans clearly-unsafe to strongly-safe)
 *  - capRateSpreadVsMarket: -2pp -> 0 pts, +2pp -> 100 pts
 *  - appreciationRate:      0% -> 0 pts,  6%+ -> 100 pts
 */
export function calculateInvestmentScore(input: InvestmentScoreInput): ScoreBreakdown {
  const normalized = {
    cashOnCash: normalizeLinear(input.cashOnCash, 0, 0.12),
    dscr: normalizeLinear(input.dscr, 0.8, 1.5),
    capRateVsMarket: normalizeLinear(input.capRateSpreadVsMarket, -0.02, 0.02),
    appreciationContext: normalizeLinear(input.appreciationRate, 0, 0.06),
  };

  const components = {
    cashOnCash: {
      raw: input.cashOnCash,
      normalized: normalized.cashOnCash,
      weight: INVESTMENT_SCORE_WEIGHTS.cashOnCash,
      contribution: (normalized.cashOnCash * INVESTMENT_SCORE_WEIGHTS.cashOnCash) / 100,
    },
    dscr: {
      raw: input.dscr,
      normalized: normalized.dscr,
      weight: INVESTMENT_SCORE_WEIGHTS.dscr,
      contribution: (normalized.dscr * INVESTMENT_SCORE_WEIGHTS.dscr) / 100,
    },
    capRateVsMarket: {
      raw: input.capRateSpreadVsMarket,
      normalized: normalized.capRateVsMarket,
      weight: INVESTMENT_SCORE_WEIGHTS.capRateVsMarket,
      contribution: (normalized.capRateVsMarket * INVESTMENT_SCORE_WEIGHTS.capRateVsMarket) / 100,
    },
    appreciationContext: {
      raw: input.appreciationRate,
      normalized: normalized.appreciationContext,
      weight: INVESTMENT_SCORE_WEIGHTS.appreciationContext,
      contribution: (normalized.appreciationContext * INVESTMENT_SCORE_WEIGHTS.appreciationContext) / 100,
    },
  };

  const score = clamp(
    Object.values(components).reduce((sum, c) => sum + c.contribution, 0),
    0,
    100
  );

  return { score, components };
}

export interface RiskScoreInput {
  /** Fraction of NOI represented by the single largest unit's rent — how much one vacancy hurts. 0 = no exposure, 1 = total exposure. */
  vacancySensitivity: number;
  /** 0 = fixed-rate with no near-term renewal, 1 = variable rate or renewal imminent. */
  rateResetExposure: number;
  /** Fraction of gross rent from the single largest tenant/unit. 0-1. */
  singleTenantConcentration: number;
  /** Caller-assessed severity of deferred-maintenance flags from condition data. 0 = none, 1 = severe. */
  deferredMaintenance: number;
}

/**
 * Risk Score (0-100, higher = riskier): a weighted composite of vacancy
 * sensitivity, rate-reset exposure, single-tenant concentration, and
 * deferred-maintenance flags (PRD §7.2). All four inputs are already
 * 0-1 fractions by convention (see field docs) — this function's job is
 * purely the documented weighting, not further normalization.
 */
export function calculateRiskScore(input: RiskScoreInput): ScoreBreakdown {
  const normalized = {
    vacancySensitivity: normalizeLinear(input.vacancySensitivity, 0, 0.5),
    rateResetExposure: normalizeLinear(input.rateResetExposure, 0, 1),
    singleTenantConcentration: normalizeLinear(input.singleTenantConcentration, 0, 1),
    deferredMaintenance: normalizeLinear(input.deferredMaintenance, 0, 1),
  };

  const components = {
    vacancySensitivity: {
      raw: input.vacancySensitivity,
      normalized: normalized.vacancySensitivity,
      weight: RISK_SCORE_WEIGHTS.vacancySensitivity,
      contribution: (normalized.vacancySensitivity * RISK_SCORE_WEIGHTS.vacancySensitivity) / 100,
    },
    rateResetExposure: {
      raw: input.rateResetExposure,
      normalized: normalized.rateResetExposure,
      weight: RISK_SCORE_WEIGHTS.rateResetExposure,
      contribution: (normalized.rateResetExposure * RISK_SCORE_WEIGHTS.rateResetExposure) / 100,
    },
    singleTenantConcentration: {
      raw: input.singleTenantConcentration,
      normalized: normalized.singleTenantConcentration,
      weight: RISK_SCORE_WEIGHTS.singleTenantConcentration,
      contribution: (normalized.singleTenantConcentration * RISK_SCORE_WEIGHTS.singleTenantConcentration) / 100,
    },
    deferredMaintenance: {
      raw: input.deferredMaintenance,
      normalized: normalized.deferredMaintenance,
      weight: RISK_SCORE_WEIGHTS.deferredMaintenance,
      contribution: (normalized.deferredMaintenance * RISK_SCORE_WEIGHTS.deferredMaintenance) / 100,
    },
  };

  const score = clamp(
    Object.values(components).reduce((sum, c) => sum + c.contribution, 0),
    0,
    100
  );

  return { score, components };
}
