"use server";

import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/get-or-create-user";
import { getOrCreateDefaultPortfolio } from "@/lib/properties/get-or-create-portfolio";
import { checkPropertyCountGate } from "@/lib/billing/check-property-count-gate";
import { PROPERTY_LIMIT_ERROR_MESSAGE } from "@/lib/billing/constants";
import { computeAnalysis } from "./compute-analysis";
import type { AnalyzerFormState } from "./types";

/**
 * PRD §3's "convert analysis to owned property" one-click flow: takes the
 * live Deal Analyzer session and creates a real Property + Mortgage record
 * from it, so nothing has to be re-entered post-close. Reuses
 * `computeAnalysis` (the same function the results panel calls) so the
 * persisted numbers (mortgage amount, CMHC premium, land transfer tax) are
 * exactly what the user saw on screen — not re-derived separately.
 *
 * Returns the new property's id rather than calling `redirect()` itself:
 * this is invoked from a plain `onClick`, not a `<form action>`, and mixing
 * a server-side `redirect()` with the caller's own try/catch for error
 * handling is a known footgun — simpler for the client to navigate itself
 * once it knows the action actually succeeded.
 */
export async function convertAnalysisToProperty(form: AnalyzerFormState): Promise<{ propertyId: string }> {
  const user = await getOrCreateUser();
  if (!user) {
    throw new Error("You must be signed in to convert an analysis to a property.");
  }

  const gate = await checkPropertyCountGate(user.id, user.subscriptionTier);
  if (!gate.allowed) {
    throw new Error(PROPERTY_LIMIT_ERROR_MESSAGE);
  }

  const portfolio = await getOrCreateDefaultPortfolio(user.id);
  const result = computeAnalysis(form);
  const startDate = form.purchase.closingDate ? new Date(form.purchase.closingDate) : new Date();

  const property = await prisma.property.create({
    data: {
      portfolioId: portfolio.id,
      address: form.property.address.trim() || "Untitled property",
      propertyType: form.property.propertyType,
      unitCount: form.income.units.length,
      bedrooms: form.property.bedsPerUnit || null,
      bathrooms: form.property.bathsPerUnit || null,
      sqft: form.property.sqft || null,
      yearBuilt: form.property.yearBuilt || null,
      status: "OWNED",

      purchasePrice: form.purchase.purchasePrice,
      closingDate: form.purchase.closingDate ? new Date(form.purchase.closingDate) : null,
      closingCostsLegal: form.purchase.closingCostsLegal,
      closingCostsInspection: form.purchase.closingCostsInspection,
      closingCostsAppraisal: form.purchase.closingCostsAppraisal,
      landTransferTax: result.landTransferTax.netTax,
      landTransferTaxProvince: form.purchase.province,
      firstTimeBuyerRebateApplied: form.purchase.isFirstTimeBuyer,
      currentValuation: form.purchase.purchasePrice,

      underwrittenGrossAnnualRent: result.grossAnnualRent,
      underwrittenOtherAnnualIncome: form.income.otherMonthlyIncome * 12,
      underwrittenVacancyRate: form.income.vacancyRate,
      underwrittenOperatingExpensesTotal: result.operatingExpensesTotal,

      mortgages: {
        create: {
          lender: form.financing.lender.trim() || null,
          principal: result.mortgageAmount,
          // Stored as a percent (e.g. 20.00), not a fraction — see get-property.ts.
          downPaymentPercent: form.financing.downPaymentRate * 100,
          isCmhcInsured: form.financing.isCmhcInsured,
          cmhcPremium: form.financing.isCmhcInsured ? result.cmhcPremium : null,
          cmhcPremiumFinanced: form.financing.cmhcPremiumFinanced,
          interestRate: form.financing.interestRate * 100,
          rateType: form.financing.rateType,
          amortizationMonths: form.financing.amortizationMonths,
          termMonths: form.financing.termMonths,
          startDate,
        },
      },

      // Carries the Analyzer's per-unit labels into real Rent Roll units, so
      // the count/labels don't have to be re-typed. Rent itself can't come
      // along the same way — Lease.rentAmount requires a Tenant, and the
      // Analyzer never collects a tenant identity — so units land empty of
      // tenants/leases until the user adds those explicitly in Rent Roll.
      units: {
        create: form.income.units.map((unit) => ({
          label: unit.label.trim() || "Unit",
          bedrooms: form.property.bedsPerUnit || null,
          bathrooms: form.property.bathsPerUnit || null,
        })),
      },
    },
    select: { id: true },
  });

  return { propertyId: property.id };
}
