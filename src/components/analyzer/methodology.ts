/**
 * Presentation-only copy: plain-language labels + the formula/source shown
 * next to every metric. Per PRD §3 ("Discover → Analyze" mitigation): "show
 * calculation methodology inline, cite Canadian-specific sources... never
 * hide the math behind a black box." This file holds strings only — no
 * calculation happens here, it just documents what the calc engine (already
 * computed elsewhere) did.
 */
export interface MetricMethodology {
  label: string;
  formula: string;
  source?: string;
}

const METHODOLOGY_KEYS = [
  "downPayment",
  "mortgageAmount",
  "ltv",
  "cmhcPremium",
  "monthlyMortgagePayment",
  "landTransferTax",
  "totalCashInvested",
  "grossAnnualRent",
  "vacancyLoss",
  "egi",
  "operatingExpensesTotal",
  "noi",
  "capRate",
  "cashFlow",
  "cashOnCash",
  "dscr",
  "roiYear1",
  "equityGrowth",
  "irr",
  "houseHackEffectiveHousingCost",
  "brrrrRefinanceProceeds",
  "brrrrCapitalLeft",
  "investmentScore",
  "riskScore",
] as const;

export type MetricKey = (typeof METHODOLOGY_KEYS)[number];

export const METHODOLOGY: Record<MetricKey, MetricMethodology> = {
  downPayment: {
    label: "Down Payment",
    formula: "Purchase price × down payment %",
  },
  mortgageAmount: {
    label: "Mortgage Amount",
    formula: "Purchase price − down payment (+ CMHC premium, if financed into the loan)",
  },
  ltv: {
    label: "Loan-to-Value",
    formula: "Mortgage amount ÷ purchase price",
  },
  cmhcPremium: {
    label: "CMHC Premium",
    formula: "Mortgage amount × tiered rate for the loan's LTV",
    source: "CMHC published premium schedule (updatable rate table)",
  },
  monthlyMortgagePayment: {
    label: "Monthly Mortgage Payment",
    formula: "Standard amortization formula, using the Canadian semi-annual-compounding rate — not the US monthly-compounding convention",
    source: "Canadian mortgage regulation: nominal rate compounds semi-annually regardless of payment frequency",
  },
  landTransferTax: {
    label: "Land Transfer Tax",
    formula: "Provincial marginal-bracket tax + municipal tax (Toronto only) − first-time-buyer rebate, if eligible",
    source: "Ontario Land Transfer Tax Act + City of Toronto Municipal Land Transfer Tax bylaw",
  },
  totalCashInvested: {
    label: "Total Cash Invested",
    formula: "Down payment + closing costs + land transfer tax + rehab budget (if any)",
  },
  grossAnnualRent: {
    label: "Gross Annual Rent",
    formula: "Sum of all units' monthly rent × 12",
  },
  vacancyLoss: {
    label: "Vacancy Loss",
    formula: "Gross annual rent × vacancy rate %",
  },
  egi: {
    label: "Effective Gross Income (EGI)",
    formula: "Gross rent + other income − vacancy loss",
  },
  operatingExpensesTotal: {
    label: "Operating Expenses",
    formula: "Sum of all opex line items — excludes mortgage principal & interest, which are financing costs, not operating costs",
  },
  noi: {
    label: "Net Operating Income (NOI)",
    formula: "EGI − operating expenses",
  },
  capRate: {
    label: "Cap Rate",
    formula: "NOI ÷ purchase price",
  },
  cashFlow: {
    label: "Cash Flow (before tax)",
    formula: "NOI − annual debt service (principal + interest)",
  },
  cashOnCash: {
    label: "Cash-on-Cash Return",
    formula: "Annual pre-tax cash flow ÷ total cash invested",
  },
  dscr: {
    label: "Debt Service Coverage Ratio (DSCR)",
    formula: "NOI ÷ annual debt service",
    source: "Rated against typical Canadian lender thresholds: <1.00 weak, 1.00–1.25 caution, >1.25 strong",
  },
  roiYear1: {
    label: "ROI (Year 1)",
    formula: "(Cash flow + principal paydown + appreciation) ÷ total cash invested",
  },
  equityGrowth: {
    label: "Equity Growth",
    formula: "Principal paydown (from the amortization schedule) + appreciation, compounded annually at your assumed rate",
  },
  irr: {
    label: "Internal Rate of Return (IRR)",
    formula: "Multi-year cash flow model — hold-period cash flow + net sale proceeds — discounted to a single annualized rate",
  },
  houseHackEffectiveHousingCost: {
    label: "Effective Housing Cost (House Hack)",
    formula: "Your share of debt service + your share of opex − rent collected from the other unit(s)",
  },
  brrrrRefinanceProceeds: {
    label: "Refinance Proceeds",
    formula: "After-repair value (ARV) × refinance LTV %",
  },
  brrrrCapitalLeft: {
    label: "Capital Left in Deal",
    formula: "All-in cost (purchase + rehab + holding) − refinance proceeds. Negative means the refinance pulled out more cash than you put in.",
  },
  investmentScore: {
    label: "Investment Score",
    formula: "Weighted composite (0–100) of cash-on-cash, DSCR, cap rate vs. market comps, and appreciation context",
    source: "Weights and normalization ranges are fixed constants, not a hidden model — see src/lib/calc/constants.ts",
  },
  riskScore: {
    label: "Risk Score",
    formula: "Weighted composite (0–100, higher = riskier) of vacancy sensitivity, rate-reset exposure, tenant concentration, and deferred maintenance",
    source: "Weights and normalization ranges are fixed constants, not a hidden model — see src/lib/calc/constants.ts",
  },
};

// Dev-time guard: catches a METHODOLOGY_KEYS/METHODOLOGY entry drifting out
// of sync (e.g. a new metric key added to one but not the other).
if (process.env.NODE_ENV !== "production") {
  const missing = METHODOLOGY_KEYS.filter((key) => !(key in METHODOLOGY));
  if (missing.length > 0) {
    throw new Error(`METHODOLOGY is missing entries for: ${missing.join(", ")}`);
  }
}
