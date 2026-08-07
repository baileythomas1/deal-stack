import { ONTARIO_RENT_INCREASE_GUIDELINE_BY_YEAR } from "./constants";

export interface OntarioGuidelineLookup {
  /** As a fraction (e.g. 0.025 = 2.5%). */
  rate: number;
  /** The year this rate actually applies to. */
  year: number;
  /** True if `year` isn't the requested year — the table doesn't have that year yet, so this is the most recent known rate instead of a guess. */
  isFallback: boolean;
}

/**
 * Looks up Ontario's rent increase guideline for a given year. Never
 * fabricates a rate for an unconfirmed year — falls back to the most
 * recent year actually in `ONTARIO_RENT_INCREASE_GUIDELINE_BY_YEAR` and
 * flags it via `isFallback` so the caller can surface "this may be stale,
 * verify the current posting" rather than silently using a guess.
 */
export function getOntarioRentIncreaseGuideline(year: number): OntarioGuidelineLookup {
  const known = ONTARIO_RENT_INCREASE_GUIDELINE_BY_YEAR[year];
  if (known !== undefined) {
    return { rate: known, year, isFallback: false };
  }

  const knownYears = Object.keys(ONTARIO_RENT_INCREASE_GUIDELINE_BY_YEAR).map(Number);
  if (knownYears.length === 0) {
    throw new Error("No Ontario rent increase guideline rates are configured in ONTARIO_RENT_INCREASE_GUIDELINE_BY_YEAR.");
  }
  const mostRecentKnownYear = Math.max(...knownYears);
  return { rate: ONTARIO_RENT_INCREASE_GUIDELINE_BY_YEAR[mostRecentKnownYear], year: mostRecentKnownYear, isFallback: true };
}

/**
 * Maximum rent a guideline-compliant increase can reach, given the current
 * rent and guideline rate (fraction). Rounded to the cent: rent is always
 * a whole-cent amount, and comparing raw floating-point products against a
 * user-entered dollar figure is a real bug, not a theoretical one — e.g.
 * 2000 * 1.021 is 2041.9999999999998 in IEEE 754, which would flag an
 * exact $2,042 increase as above-guideline when it's precisely at the cap.
 */
export function calculateMaxGuidelineRent(currentRent: number, guidelineRate: number): number {
  return Math.round(currentRent * (1 + guidelineRate) * 100) / 100;
}

/** True if `proposedRent` exceeds what the guideline allows — the trigger for requiring an override + reason (PRD §13). */
export function isRentIncreaseAboveGuideline(currentRent: number, proposedRent: number, guidelineRate: number): boolean {
  return proposedRent > calculateMaxGuidelineRent(currentRent, guidelineRate);
}

/**
 * Ontario rule: rent can only be increased once every 12 months — the new
 * amount can't take effect earlier than 12 months after the tenant's last
 * increase (or lease start, if there hasn't been one yet). Unlike the
 * guideline % cap, this timing rule has no override in the PRD — it's a
 * hard block.
 */
export function isRentIncreaseTimingValid(lastIncreaseOrLeaseStart: Date, proposedEffectiveDate: Date): boolean {
  const earliestAllowed = new Date(lastIncreaseOrLeaseStart);
  earliestAllowed.setFullYear(earliestAllowed.getFullYear() + 1);
  return proposedEffectiveDate.getTime() >= earliestAllowed.getTime();
}

/** The earliest date a rent increase could next take effect — for display ("next eligible: ..."). */
export function nextEligibleRentIncreaseDate(lastIncreaseOrLeaseStart: Date): Date {
  const earliestAllowed = new Date(lastIncreaseOrLeaseStart);
  earliestAllowed.setFullYear(earliestAllowed.getFullYear() + 1);
  return earliestAllowed;
}
