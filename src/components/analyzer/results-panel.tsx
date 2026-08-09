import type { ReactNode } from "react";
import type { AnalysisResult } from "./compute-analysis";
import { formatCurrency, formatPercent, formatRatio, formatScore } from "@/lib/format";
import { MetricRow } from "./metric-row";
import type { AnalyzerFormState } from "./types";

const DSCR_BADGE_STYLES = {
  green: "bg-gold-100 text-gold-700",
  amber: "border border-warning-600 text-warning-600",
  red: "bg-warning-600 text-white",
} as const;

const DSCR_BADGE_LABELS = {
  green: "Strong",
  amber: "Caution",
  red: "Weak",
} as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-navy-200 bg-white p-5">
      <h3 className="font-display text-lg font-semibold text-navy-950">{title}</h3>
      <div className="mt-2">{children}</div>
    </section>
  );
}

export function ResultsPanel({ result, form }: { result: AnalysisResult; form: AnalyzerFormState }) {
  const cashFlowTone = result.cashFlow >= 0 ? "positive" : "negative";
  const cashOnCashTone = result.cashOnCash >= 0 ? "positive" : "negative";

  return (
    <div className="flex flex-col gap-6">
      <Section title="Financing">
        <MetricRow metricKey="downPayment" value={formatCurrency(result.downPayment)} />
        <MetricRow metricKey="mortgageAmount" value={formatCurrency(result.mortgageAmount)} />
        <MetricRow metricKey="ltv" value={formatPercent(result.ltv)} />
        {form.financing.isCmhcInsured && (
          <MetricRow metricKey="cmhcPremium" value={formatCurrency(result.cmhcPremium)} />
        )}
        <MetricRow metricKey="monthlyMortgagePayment" value={formatCurrency(result.monthlyMortgagePayment)} />
      </Section>

      <Section title="Purchase Costs">
        <MetricRow metricKey="landTransferTax" value={formatCurrency(result.landTransferTax.netTax)} />
        <MetricRow metricKey="totalCashInvested" value={formatCurrency(result.totalCashInvested)} />
      </Section>

      <Section title="Income & Expenses">
        <MetricRow metricKey="grossAnnualRent" value={formatCurrency(result.grossAnnualRent)} />
        <MetricRow metricKey="vacancyLoss" value={formatCurrency(result.vacancyLoss)} />
        <MetricRow metricKey="egi" value={formatCurrency(result.egi)} />
        <MetricRow metricKey="operatingExpensesTotal" value={formatCurrency(result.operatingExpensesTotal)} />
        <MetricRow metricKey="noi" value={formatCurrency(result.noi)} />
      </Section>

      <Section title="Returns">
        <MetricRow metricKey="capRate" value={formatPercent(result.capRate)} />
        <MetricRow metricKey="cashFlow" value={formatCurrency(result.cashFlow)} tone={cashFlowTone} />
        <MetricRow metricKey="cashOnCash" value={formatPercent(result.cashOnCash)} tone={cashOnCashTone} />

        <div className="flex flex-col gap-1 border-b border-navy-200 py-3">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm text-navy-700">Debt Service Coverage Ratio (DSCR)</span>
            <span className="flex items-center gap-2">
              <span className="font-tabular text-lg font-medium text-navy-950">{formatRatio(result.dscr)}</span>
              <span className={`rounded px-2 py-0.5 text-xs font-semibold ${DSCR_BADGE_STYLES[result.dscrRating]}`}>
                {DSCR_BADGE_LABELS[result.dscrRating]}
              </span>
            </span>
          </div>
          <p className="text-xs leading-snug text-navy-500">
            NOI ÷ annual debt service — rated against typical Canadian lender thresholds: &lt;1.00 weak, 1.00–1.25
            caution, &gt;1.25 strong
          </p>
        </div>

        <MetricRow metricKey="roiYear1" value={formatPercent(result.roiYear1)} tone={result.roiYear1 >= 0 ? "positive" : "negative"} />
        <MetricRow
          metricKey="equityGrowth"
          value={`${formatCurrency(result.equityGrowth.totalEquityGrowth)} over ${form.assumptions.holdingPeriodYears}yr`}
        />
        <MetricRow
          metricKey="irr"
          value={result.irr === null ? "N/A — no valid rate for these cash flows" : formatPercent(result.irr)}
          tone={result.irr !== null && result.irr >= 0 ? "positive" : "negative"}
        />
      </Section>

      {result.houseHackEffectiveHousingCost !== null && (
        <Section title="House Hack">
          <MetricRow
            metricKey="houseHackEffectiveHousingCost"
            value={`${formatCurrency(result.houseHackEffectiveHousingCost)}/yr (${formatCurrency(result.houseHackEffectiveHousingCost / 12)}/mo)`}
            tone={result.houseHackEffectiveHousingCost <= 0 ? "positive" : "default"}
          />
        </Section>
      )}

      {result.brrrr && (
        <Section title="BRRRR Refinance Test">
          <MetricRow metricKey="brrrrRefinanceProceeds" value={formatCurrency(result.brrrr.refinanceProceeds)} />
          <MetricRow
            metricKey="brrrrCapitalLeft"
            value={formatCurrency(result.brrrr.capitalLeftInDeal)}
            tone={result.brrrr.returnsAllCapital ? "positive" : "default"}
          />
          <p className="pt-2 text-xs font-medium text-navy-700">
            {result.brrrr.returnsAllCapital
              ? `Returns all capital — ${formatPercent(result.brrrr.percentCapitalReturned)} of all-in cost recovered.`
              : `Returns ${formatPercent(result.brrrr.percentCapitalReturned)} of capital; the rest stays in the deal.`}
          </p>
        </Section>
      )}

      <Section title="Investment Score">
        <div className="flex items-baseline justify-between gap-4 border-b border-navy-200 py-3">
          <span className="text-sm text-navy-700">{"Overall score"}</span>
          <span className="font-tabular text-2xl font-semibold text-gold-700">{formatScore(result.investmentScore.score)}</span>
        </div>
        <p className="pt-2 text-xs leading-snug text-navy-500">{METHODOLOGY_INVESTMENT_NOTE}</p>
        <ScoreBreakdownList components={result.investmentScore.components} />
      </Section>

      <Section title="Risk Score">
        <div className="flex items-baseline justify-between gap-4 border-b border-navy-200 py-3">
          <span className="text-sm text-navy-700">{"Overall score (higher = riskier)"}</span>
          <span className="font-tabular text-2xl font-semibold text-warning-600">{formatScore(result.riskScore.score)}</span>
        </div>
        <p className="pt-2 text-xs leading-snug text-navy-500">{METHODOLOGY_RISK_NOTE}</p>
        <ScoreBreakdownList components={result.riskScore.components} />
      </Section>
    </div>
  );
}

const METHODOLOGY_INVESTMENT_NOTE =
  "Weighted composite (0–100) of cash-on-cash, DSCR, cap rate vs. market comps, and appreciation context. Fixed weights, not a hidden model — see src/lib/calc/constants.ts.";
const METHODOLOGY_RISK_NOTE =
  "Weighted composite (0–100) of vacancy sensitivity, rate-reset exposure, tenant concentration, and deferred maintenance. Fixed weights, not a hidden model — see src/lib/calc/constants.ts.";

function ScoreBreakdownList({
  components,
}: {
  components: Record<string, { raw: number; normalized: number; weight: number; contribution: number }>;
}) {
  return (
    <ul className="mt-2 flex flex-col gap-1">
      {Object.entries(components).map(([key, c]) => (
        <li key={key} className="flex items-center justify-between text-xs text-navy-500">
          <span className="capitalize">{key.replace(/([A-Z])/g, " $1").trim()}</span>
          <span className="font-tabular">
            {Math.round(c.normalized)}/100 × {c.weight}% weight = {c.contribution.toFixed(1)} pts
          </span>
        </li>
      ))}
    </ul>
  );
}
