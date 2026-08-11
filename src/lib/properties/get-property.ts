import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/get-or-create-user";
import { computeLiveGrossAnnualRent } from "./live-financials";
import type { PropertyType, PropertyStatus, RateType } from "@/generated/prisma/enums";

/**
 * Plain, JSON-serializable view models — Prisma's Decimal fields come back
 * as `Decimal` instances, which aren't valid props to pass from a Server
 * Component into a Client Component (the Mortgage tab needs to be
 * interactive for the payoff calculator). Every Decimal is converted to a
 * plain `number` here, once, at the data-access boundary.
 *
 * `interestRate` and `downPaymentPercent` are stored in the database as
 * PERCENT numbers (e.g. 5.25 meaning 5.25%) to match the schema's decimal
 * precision, but the calc engine's convention (see src/lib/calc/types.ts)
 * is fractions (0.0525). `interestRate` is converted to a fraction here so
 * every caller downstream can hand it straight to `@/lib/calc` without
 * re-deriving the convention; `downPaymentPercent` is left as a percent
 * since nothing here recomputes a mortgage from it (the stored `principal`
 * is already the authoritative loan amount).
 */
export interface MortgageViewModel {
  id: string;
  lender: string | null;
  principal: number;
  downPaymentPercent: number | null;
  isCmhcInsured: boolean;
  cmhcPremium: number | null;
  cmhcPremiumFinanced: boolean;
  interestRate: number;
  rateType: RateType;
  amortizationMonths: number;
  termMonths: number;
  startDate: Date;
}

export interface PropertyViewModel {
  id: string;
  address: string;
  propertyType: PropertyType;
  unitCount: number;
  bedrooms: number | null;
  bathrooms: number | null;
  sqft: number | null;
  yearBuilt: number | null;
  status: PropertyStatus;
  purchasePrice: number | null;
  closingDate: Date | null;
  closingCostsLegal: number | null;
  closingCostsInspection: number | null;
  closingCostsAppraisal: number | null;
  landTransferTax: number | null;
  landTransferTaxProvince: string | null;
  firstTimeBuyerRebateApplied: boolean;
  currentValuation: number | null;
  underwrittenGrossAnnualRent: number | null;
  underwrittenOtherAnnualIncome: number | null;
  underwrittenVacancyRate: number | null;
  underwrittenOperatingExpensesTotal: number | null;
  /** Sum of active-lease rent across real Rent Roll units, annualized — `null` when the property has no Unit rows yet. See src/lib/properties/live-financials.ts. */
  liveGrossAnnualRent: number | null;
  createdAt: Date;
  currentMortgage: MortgageViewModel | null;
}

function toNumberOrNull(value: { toNumber(): number } | null): number | null {
  return value === null ? null : value.toNumber();
}

/**
 * Fetches a property scoped to the signed-in user — returns `null` if the
 * property doesn't exist OR belongs to someone else's portfolio (the same
 * response either way, so this can't be used to probe which property IDs
 * exist). Wrapped in `cache()` so the layout and each tab's page can call
 * this with the same ID and only hit the database once per request.
 */
export const getPropertyForCurrentUser = cache(async (propertyId: string): Promise<PropertyViewModel | null> => {
  const user = await getOrCreateUser();
  if (!user) return null;

  const property = await prisma.property.findFirst({
    where: { id: propertyId, portfolio: { userId: user.id } },
    include: {
      mortgages: { orderBy: { startDate: "desc" }, take: 1 },
      units: { include: { leases: { where: { status: "ACTIVE" }, take: 1 } } },
    },
  });
  if (!property) return null;

  const mortgage = property.mortgages[0] ?? null;
  const liveGrossAnnualRent = computeLiveGrossAnnualRent(
    property.units.map((unit) => ({ activeLeaseRentAmount: unit.leases[0] ? unit.leases[0].rentAmount.toNumber() : null }))
  );

  return {
    id: property.id,
    address: property.address,
    propertyType: property.propertyType,
    unitCount: property.unitCount,
    bedrooms: property.bedrooms,
    bathrooms: toNumberOrNull(property.bathrooms),
    sqft: property.sqft,
    yearBuilt: property.yearBuilt,
    status: property.status,
    purchasePrice: toNumberOrNull(property.purchasePrice),
    closingDate: property.closingDate,
    closingCostsLegal: toNumberOrNull(property.closingCostsLegal),
    closingCostsInspection: toNumberOrNull(property.closingCostsInspection),
    closingCostsAppraisal: toNumberOrNull(property.closingCostsAppraisal),
    landTransferTax: toNumberOrNull(property.landTransferTax),
    landTransferTaxProvince: property.landTransferTaxProvince,
    firstTimeBuyerRebateApplied: property.firstTimeBuyerRebateApplied,
    currentValuation: toNumberOrNull(property.currentValuation),
    underwrittenGrossAnnualRent: toNumberOrNull(property.underwrittenGrossAnnualRent),
    underwrittenOtherAnnualIncome: toNumberOrNull(property.underwrittenOtherAnnualIncome),
    underwrittenVacancyRate: toNumberOrNull(property.underwrittenVacancyRate),
    underwrittenOperatingExpensesTotal: toNumberOrNull(property.underwrittenOperatingExpensesTotal),
    liveGrossAnnualRent,
    createdAt: property.createdAt,
    currentMortgage: mortgage
      ? {
          id: mortgage.id,
          lender: mortgage.lender,
          principal: mortgage.principal.toNumber(),
          downPaymentPercent: toNumberOrNull(mortgage.downPaymentPercent),
          isCmhcInsured: mortgage.isCmhcInsured,
          cmhcPremium: toNumberOrNull(mortgage.cmhcPremium),
          cmhcPremiumFinanced: mortgage.cmhcPremiumFinanced,
          interestRate: mortgage.interestRate.toNumber() / 100,
          rateType: mortgage.rateType,
          amortizationMonths: mortgage.amortizationMonths,
          termMonths: mortgage.termMonths,
          startDate: mortgage.startDate,
        }
      : null,
  };
});
