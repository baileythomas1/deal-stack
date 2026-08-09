import { notFound } from "next/navigation";
import Link from "next/link";
import { getOrCreateUser } from "@/lib/get-or-create-user";
import { getPropertyForCurrentUser } from "@/lib/properties/get-property";
import { computeInvestmentReportMetrics } from "@/lib/reports/compute-investment-report-metrics";
import { formatCurrency, formatPercent, formatRatio } from "@/lib/format";

export default async function AnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [user, property] = await Promise.all([getOrCreateUser(), getPropertyForCurrentUser(id)]);
  if (!user || !property) notFound();

  const metrics = computeInvestmentReportMetrics(property);
  const isFree = user.subscriptionTier === "FREE";

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Stat label="Cap Rate" value={metrics.capRate !== null ? formatPercent(metrics.capRate) : "—"} />
        <Stat
          label="Projected Monthly Cash Flow"
          value={metrics.monthlyCashFlow !== null ? formatCurrency(metrics.monthlyCashFlow) : "—"}
          tone={metrics.monthlyCashFlow === null ? "default" : metrics.monthlyCashFlow >= 0 ? "positive" : "negative"}
        />
        <Stat label="Cash-on-Cash Return" value={metrics.cashOnCashReturn !== null ? formatPercent(metrics.cashOnCashReturn) : "—"} />
        <Stat label="DSCR" value={metrics.dscr !== null ? formatRatio(metrics.dscr) : "—"} />
        <Stat label="Net Operating Income" value={metrics.noi !== null ? formatCurrency(metrics.noi) : "—"} />
        <Stat label="Current Equity" value={metrics.currentEquity !== null ? formatCurrency(metrics.currentEquity) : "—"} tone="positive" />
      </div>

      <section className="rounded-lg border border-navy-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy-950">Investment Report</h2>
        <p className="mt-1 text-sm text-navy-700">
          A full PDF export of this property&apos;s purchase, financing, income &amp; expenses, key returns, and current equity.
        </p>
        {isFree && (
          <p className="mt-2 text-xs text-warning-600">
            Free-tier exports include a watermark.{" "}
            <Link href="/billing" className="underline">
              Upgrade to Pro
            </Link>{" "}
            for a clean export.
          </p>
        )}
        <a
          href={`/properties/${id}/report`}
          className="mt-3 inline-block rounded-md bg-navy-950 px-4 py-2 text-sm font-semibold text-navy-50 hover:bg-navy-900"
        >
          Download Investment Report (PDF)
        </a>
      </section>
    </div>
  );
}

function Stat({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "positive" | "negative" }) {
  const toneClass = tone === "positive" ? "text-gold-700" : tone === "negative" ? "text-warning-600" : "text-navy-950";
  return (
    <div className="rounded-lg border border-navy-200 bg-white p-4">
      <p className="text-xs font-medium text-navy-500">{label}</p>
      <p className={`font-tabular mt-1 text-xl font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}
