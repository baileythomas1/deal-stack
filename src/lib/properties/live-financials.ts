import { calculateVacancyLoss } from "@/lib/calc";

/**
 * Live gross annual rent derived from real Rent Roll occupancy — sum of each
 * unit's active lease rent (a vacant unit contributes $0, not a discount off
 * a stale vacancy-rate assumption). `null` when the property has zero Unit
 * rows at all, meaning Rent Roll hasn't been used yet and there's no live
 * signal to prefer over the frozen underwriting snapshot.
 */
export function computeLiveGrossAnnualRent(units: { activeLeaseRentAmount: number | null }[]): number | null {
  if (units.length === 0) return null;
  return units.reduce((sum, unit) => sum + (unit.activeLeaseRentAmount ?? 0), 0) * 12;
}

export interface ResolvedGrossRent {
  grossAnnualRent: number;
  /** Already $0 whenever `liveGrossAnnualRent` was used — real per-unit vacancy is already reflected in it, so a separate vacancy-rate haircut would double-count. */
  vacancyLoss: number;
  /** `false` only when neither a live Rent Roll figure nor an underwriting snapshot exists. */
  hasData: boolean;
}

/**
 * Prefers live Rent Roll rent over the frozen underwriting snapshot
 * whenever the property actually has units — this is the one thing that
 * makes editing Rent Roll visibly affect cash flow. Other income, vacancy
 * rate, and operating expenses have no live equivalent yet (Financials tab
 * isn't built), so those keep coming from the snapshot regardless.
 */
export function resolveGrossAnnualRentAndVacancyLoss(
  liveGrossAnnualRent: number | null,
  underwrittenGrossAnnualRent: number | null,
  underwrittenVacancyRate: number | null
): ResolvedGrossRent {
  if (liveGrossAnnualRent !== null) {
    return { grossAnnualRent: liveGrossAnnualRent, vacancyLoss: 0, hasData: true };
  }
  if (underwrittenGrossAnnualRent !== null) {
    const grossAnnualRent = underwrittenGrossAnnualRent;
    return {
      grossAnnualRent,
      vacancyLoss: calculateVacancyLoss(grossAnnualRent, underwrittenVacancyRate ?? 0),
      hasData: true,
    };
  }
  return { grossAnnualRent: 0, vacancyLoss: 0, hasData: false };
}
