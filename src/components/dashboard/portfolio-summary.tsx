import { formatCurrency } from "@/lib/format";
import type { PortfolioSummary } from "@/lib/dashboard/aggregate";

export function PortfolioSummaryStrip({ summary }: { summary: PortfolioSummary }) {
  const unitsFootnote =
    summary.unitsTrackedCount !== summary.totalUnitCount
      ? `${summary.unitsTrackedCount} of ${summary.totalUnitCount} declared units tracked in Rent Roll.`
      : undefined;

  return (
    <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <SummaryTile label="Properties" value={String(summary.propertyCount)} />
      <SummaryTile
        label="Projected Monthly Cash Flow"
        value={formatCurrency(summary.totalMonthlyCashFlow)}
        tone={summary.totalMonthlyCashFlow >= 0 ? "positive" : "negative"}
        footnote={[
          "Based on underwriting at purchase — not adjusted for current vacancies or unpaid rent.",
          summary.propertiesMissingCashFlowDataCount > 0
            ? `Excludes ${summary.propertiesMissingCashFlowDataCount} propert${summary.propertiesMissingCashFlowDataCount === 1 ? "y" : "ies"} without underwriting data.`
            : undefined,
        ]
          .filter(Boolean)
          .join(" ")}
      />
      <SummaryTile
        label="Total Equity"
        value={formatCurrency(summary.totalEquity)}
        tone={summary.totalEquity >= 0 ? "positive" : "negative"}
        footnote={
          summary.propertiesMissingEquityDataCount > 0
            ? `Excludes ${summary.propertiesMissingEquityDataCount} propert${summary.propertiesMissingEquityDataCount === 1 ? "y" : "ies"} without a valuation or mortgage on file.`
            : undefined
        }
      />
      <SummaryTile label="Units (Occupied / Vacant)" value={`${summary.occupiedUnitCount} / ${summary.vacantUnitCount}`} footnote={unitsFootnote} />
    </section>
  );
}

function SummaryTile({
  label,
  value,
  tone = "default",
  footnote,
}: {
  label: string;
  value: string;
  tone?: "default" | "positive" | "negative";
  footnote?: string;
}) {
  const toneClass = tone === "positive" ? "text-gold-700" : tone === "negative" ? "text-warning-600" : "text-navy-950";
  return (
    <div className="rounded-lg border border-navy-200 bg-white p-4">
      <p className="text-xs font-medium text-navy-500">{label}</p>
      <p className={`font-tabular mt-1 text-xl font-semibold ${toneClass}`}>{value}</p>
      {footnote && <p className="mt-1 text-[11px] leading-snug text-navy-500">{footnote}</p>}
    </div>
  );
}
