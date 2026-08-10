import { notFound } from "next/navigation";
import {
  calculateAnnualDebtService,
  calculateCashFlow,
  calculateEGI,
  calculateMonthlyMortgagePayment,
  calculateNOI,
  calculateVacancyLoss,
} from "@/lib/calc";
import { getPropertyForCurrentUser } from "@/lib/properties/get-property";
import { PROPERTY_TYPE_OPTIONS } from "@/components/analyzer/types";
import { formatCurrency, formatDate, formatMonths, formatPercent } from "@/lib/format";
import { computeMortgageStatus } from "@/components/property-workspace/mortgage-status";
import { EditPropertyForm } from "@/components/property-workspace/edit-property-form";
import { DeletePropertyButton } from "@/components/property-workspace/delete-property-button";

export default async function PropertyOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const property = await getPropertyForCurrentUser(id);
  if (!property) notFound();

  const mortgage = property.currentMortgage;
  const mortgageStatus = mortgage ? computeMortgageStatus(mortgage) : null;

  const hasUnderwriting = property.underwrittenGrossAnnualRent !== null;
  let cashFlow: number | null = null;
  if (hasUnderwriting) {
    const grossAnnualRent = property.underwrittenGrossAnnualRent ?? 0;
    const otherAnnualIncome = property.underwrittenOtherAnnualIncome ?? 0;
    const vacancyRate = property.underwrittenVacancyRate ?? 0;
    const opexTotal = property.underwrittenOperatingExpensesTotal ?? 0;

    const vacancyLoss = calculateVacancyLoss(grossAnnualRent, vacancyRate);
    const egi = calculateEGI(grossAnnualRent, otherAnnualIncome, vacancyLoss);
    const noi = calculateNOI(egi, opexTotal);

    const annualDebtService = mortgage
      ? calculateAnnualDebtService(calculateMonthlyMortgagePayment(mortgage.principal, mortgage.interestRate, mortgage.amortizationMonths))
      : 0;

    cashFlow = calculateCashFlow(noi, annualDebtService);
  }

  const equity =
    property.currentValuation !== null && mortgageStatus ? property.currentValuation - mortgageStatus.outstandingBalance : null;

  const propertyTypeLabel = PROPERTY_TYPE_OPTIONS.find((o) => o.value === property.propertyType)?.label ?? property.propertyType;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SnapshotStat
          label="Projected Monthly Cash Flow"
          value={cashFlow === null ? "No underwriting data" : formatCurrency(cashFlow / 12)}
          tone={cashFlow === null ? "default" : cashFlow >= 0 ? "positive" : "negative"}
        />
        <SnapshotStat
          label="Equity"
          value={equity === null ? "No valuation on file" : formatCurrency(equity)}
          tone={equity === null ? "default" : "positive"}
        />
        <SnapshotStat
          label="Mortgage Renewal"
          value={mortgageStatus ? formatDate(mortgageStatus.renewalDate) : "No mortgage on file"}
          tone={mortgageStatus?.isPastMaturity ? "negative" : "default"}
        />
      </div>

      <section className="rounded-lg border border-navy-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy-950">Property</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
          <Fact label="Address" value={property.address} />
          <Fact label="Type" value={propertyTypeLabel} />
          <Fact label="Units" value={String(property.unitCount)} />
          <Fact label="Bedrooms" value={property.bedrooms !== null ? String(property.bedrooms) : "—"} />
          <Fact label="Bathrooms" value={property.bathrooms !== null ? String(property.bathrooms) : "—"} />
          <Fact label="Square footage" value={property.sqft !== null ? `${property.sqft} sqft` : "—"} />
          <Fact label="Year built" value={property.yearBuilt !== null ? String(property.yearBuilt) : "—"} />
        </dl>

        <details className="mt-4">
          <summary className="cursor-pointer text-xs font-medium text-navy-500 hover:text-navy-700">Edit details</summary>
          <div className="mt-3">
            <EditPropertyForm
              propertyId={property.id}
              defaultAddress={property.address}
              defaultBedrooms={property.bedrooms}
              defaultBathrooms={property.bathrooms}
              defaultSqft={property.sqft}
              defaultYearBuilt={property.yearBuilt}
            />
          </div>
        </details>
      </section>

      <section className="rounded-lg border border-navy-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy-950">Purchase</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
          <Fact label="Purchase price" value={property.purchasePrice !== null ? formatCurrency(property.purchasePrice) : "—"} />
          <Fact label="Closing date" value={property.closingDate ? formatDate(property.closingDate) : "—"} />
          <Fact
            label="Closing costs"
            value={formatCurrency(
              (property.closingCostsLegal ?? 0) + (property.closingCostsInspection ?? 0) + (property.closingCostsAppraisal ?? 0)
            )}
          />
          <Fact label="Land transfer tax" value={property.landTransferTax !== null ? formatCurrency(property.landTransferTax) : "—"} />
          <Fact label="Province" value={property.landTransferTaxProvince ?? "—"} />
          <Fact label="First-time buyer rebate" value={property.firstTimeBuyerRebateApplied ? "Applied" : "Not applied"} />
        </dl>
      </section>

      <section className="rounded-lg border border-navy-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy-950">Financing</h2>
        {mortgage ? (
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
            <Fact label="Lender" value={mortgage.lender ?? "—"} />
            <Fact label="Principal" value={formatCurrency(mortgage.principal)} />
            <Fact label="Rate" value={`${formatPercent(mortgage.interestRate)} ${mortgage.rateType === "FIXED" ? "fixed" : "variable"}`} />
            <Fact label="Amortization" value={formatMonths(mortgage.amortizationMonths)} />
            <Fact label="Term" value={formatMonths(mortgage.termMonths)} />
            <Fact label="Down payment" value={mortgage.downPaymentPercent !== null ? `${mortgage.downPaymentPercent.toFixed(2)}%` : "—"} />
          </dl>
        ) : (
          <p className="mt-3 text-sm text-navy-500">No mortgage on file for this property.</p>
        )}
      </section>

      <section className="rounded-lg border border-warning-600/30 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy-950">Danger Zone</h2>
        <p className="mt-1 text-xs text-navy-500">Permanently delete this property and everything under it.</p>
        <div className="mt-3">
          <DeletePropertyButton propertyId={property.id} propertyAddress={property.address} />
        </div>
      </section>
    </div>
  );
}

function SnapshotStat({ label, value, tone }: { label: string; value: string; tone: "default" | "positive" | "negative" }) {
  const toneClass = tone === "positive" ? "text-gold-700" : tone === "negative" ? "text-warning-600" : "text-navy-950";
  return (
    <div className="rounded-lg border border-navy-200 bg-white p-4">
      <p className="text-xs font-medium text-navy-500">{label}</p>
      <p className={`font-tabular mt-1 text-xl font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-navy-500">{label}</dt>
      <dd className="font-medium text-navy-950">{value}</dd>
    </div>
  );
}
