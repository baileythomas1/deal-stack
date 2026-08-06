import { notFound } from "next/navigation";
import { calculateMonthlyMortgagePayment, generateAmortizationSchedule } from "@/lib/calc";
import { getPropertyForCurrentUser } from "@/lib/properties/get-property";
import { computeMortgageStatus } from "@/components/property-workspace/mortgage-status";
import { AmortizationTable } from "@/components/property-workspace/amortization-table";
import { PayoffCalculator } from "@/components/property-workspace/payoff-calculator";
import { formatCurrency, formatDate, formatMonths, formatPercent } from "@/lib/format";

export default async function PropertyMortgagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const property = await getPropertyForCurrentUser(id);
  if (!property) notFound();

  const mortgage = property.currentMortgage;
  if (!mortgage) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-24 text-center">
        <p className="text-sm text-navy-500">No mortgage on file for this property.</p>
      </div>
    );
  }

  const status = computeMortgageStatus(mortgage);
  const monthlyPayment = calculateMonthlyMortgagePayment(mortgage.principal, mortgage.interestRate, mortgage.amortizationMonths);
  const schedule = generateAmortizationSchedule(mortgage.principal, mortgage.interestRate, mortgage.amortizationMonths);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Lender" value={mortgage.lender ?? "—"} />
        <Stat label="Rate" value={`${formatPercent(mortgage.interestRate)} ${mortgage.rateType === "FIXED" ? "fixed" : "variable"}`} />
        <Stat label="Monthly payment" value={formatCurrency(monthlyPayment)} />
        <Stat label="Renewal date" value={formatDate(status.renewalDate)} tone={status.isPastMaturity ? "negative" : "default"} />
      </div>

      <section className="rounded-lg border border-navy-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy-950">Amortization Status</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
          <Fact label="Original amortization" value={formatMonths(mortgage.amortizationMonths)} />
          <Fact label="Remaining amortization" value={formatMonths(status.monthsRemaining)} />
          <Fact label="Outstanding balance" value={formatCurrency(status.outstandingBalance)} />
          <Fact label="Term" value={formatMonths(mortgage.termMonths)} />
        </dl>
      </section>

      <PayoffCalculator principal={mortgage.principal} interestRate={mortgage.interestRate} amortizationMonths={mortgage.amortizationMonths} />

      <section className="rounded-lg border border-navy-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy-950">Live Amortization Schedule</h2>
        <p className="mt-1 text-xs text-navy-500">{schedule.length} payments · standard Canadian semi-annual-compounding formula.</p>
        <div className="mt-3">
          <AmortizationTable schedule={schedule} startDate={mortgage.startDate} />
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "negative" }) {
  return (
    <div className="rounded-lg border border-navy-200 bg-white p-4">
      <p className="text-xs font-medium text-navy-500">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${tone === "negative" ? "text-warning-600" : "text-navy-950"}`}>{value}</p>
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
