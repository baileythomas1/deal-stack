import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatCurrency, formatDate, formatPercent, formatRatio } from "@/lib/format";
import { PROPERTY_TYPE_OPTIONS } from "@/components/analyzer/types";
import type { PropertyViewModel } from "@/lib/properties/get-property";
import type { InvestmentReportMetrics } from "./compute-investment-report-metrics";

const COLORS = {
  navy950: "#0b1b33",
  navy700: "#1e3a5f",
  navy500: "#3c5b82",
  navy200: "#c3cedd",
  gold600: "#a9823e",
  gold500: "#c6a15b",
  warning600: "#b3261e",
};

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, fontFamily: "Helvetica", color: COLORS.navy950 },
  header: { marginBottom: 16, borderBottomWidth: 2, borderBottomColor: COLORS.gold500, paddingBottom: 8 },
  brand: { fontSize: 12, fontFamily: "Helvetica-Bold", color: COLORS.navy950 },
  title: { fontSize: 18, fontFamily: "Helvetica-Bold", color: COLORS.navy950, marginTop: 2 },
  subtitle: { fontSize: 9, color: COLORS.navy500, marginTop: 2 },
  section: { marginBottom: 12 },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: COLORS.navy700,
    marginBottom: 4,
    textTransform: "uppercase",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.navy200,
    paddingBottom: 2,
  },
  row: { flexDirection: "row", flexWrap: "wrap" },
  field: { width: "33%", marginBottom: 6, paddingRight: 8 },
  fieldLabel: { fontSize: 8, color: COLORS.navy500 },
  fieldValue: { fontSize: 10, fontFamily: "Helvetica-Bold", color: COLORS.navy950 },
  footer: { position: "absolute", bottom: 20, left: 36, right: 36, fontSize: 8, color: COLORS.navy500, textAlign: "center" },
  watermark: {
    position: "absolute",
    top: "42%",
    left: 0,
    right: 0,
    textAlign: "center",
    fontSize: 36,
    fontFamily: "Helvetica-Bold",
    color: COLORS.warning600,
    opacity: 0.2,
    transform: "rotate(-35deg)",
  },
});

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.row}>{children}</View>
    </View>
  );
}

const DASH = "—";

function money(value: number | null): string {
  return value === null ? DASH : formatCurrency(value);
}

function pct(value: number | null): string {
  return value === null ? DASH : formatPercent(value);
}

function ratio(value: number | null): string {
  return value === null ? DASH : formatRatio(value);
}

const DSCR_RATING_LABEL: Record<string, string> = { red: "Weak", amber: "Caution", green: "Strong" };

export interface InvestmentReportDocumentProps {
  property: PropertyViewModel;
  metrics: InvestmentReportMetrics;
  showWatermark: boolean;
  generatedAt: Date;
}

/**
 * @react-pdf/renderer document tree for the Investment Report (PRD §12,
 * first row). Investment Score / Risk Score are deliberately excluded — see
 * compute-investment-report-metrics.ts's doc comment for why. Uses the
 * built-in Helvetica family only (no custom font bundling for v1), styled
 * with the app's actual brand hex values.
 */
export function InvestmentReportDocument({ property, metrics, showWatermark, generatedAt }: InvestmentReportDocumentProps) {
  const propertyTypeLabel = PROPERTY_TYPE_OPTIONS.find((o) => o.value === property.propertyType)?.label ?? property.propertyType;

  return (
    <Document title={`DealStack Investment Report - ${property.address}`}>
      <Page size="LETTER" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>DealStack</Text>
          <Text style={styles.title}>Investment Report — {property.address}</Text>
          <Text style={styles.subtitle}>Generated {formatDate(generatedAt)}</Text>
        </View>

        <Section title="Property">
          <Field label="Type" value={propertyTypeLabel} />
          <Field label="Units" value={String(property.unitCount)} />
          <Field label="Bedrooms" value={property.bedrooms !== null ? String(property.bedrooms) : DASH} />
          <Field label="Bathrooms" value={property.bathrooms !== null ? String(property.bathrooms) : DASH} />
          <Field label="Square footage" value={property.sqft !== null ? `${property.sqft} sqft` : DASH} />
          <Field label="Year built" value={property.yearBuilt !== null ? String(property.yearBuilt) : DASH} />
        </Section>

        <Section title="Purchase">
          <Field label="Purchase price" value={money(property.purchasePrice)} />
          <Field label="Closing date" value={property.closingDate ? formatDate(property.closingDate) : DASH} />
          <Field
            label="Closing costs"
            value={money((property.closingCostsLegal ?? 0) + (property.closingCostsInspection ?? 0) + (property.closingCostsAppraisal ?? 0))}
          />
          <Field label="Land transfer tax" value={money(property.landTransferTax)} />
          <Field label="Province" value={property.landTransferTaxProvince ?? DASH} />
          <Field label="Current valuation" value={money(property.currentValuation)} />
        </Section>

        <Section title="Financing">
          <Field label="Lender" value={property.currentMortgage?.lender ?? DASH} />
          <Field label="Principal" value={money(property.currentMortgage?.principal ?? null)} />
          <Field
            label="Rate"
            value={
              property.currentMortgage
                ? `${pct(property.currentMortgage.interestRate)} ${property.currentMortgage.rateType === "FIXED" ? "fixed" : "variable"}`
                : DASH
            }
          />
          <Field label="Amortization (months)" value={property.currentMortgage ? String(property.currentMortgage.amortizationMonths) : DASH} />
          <Field label="Term (months)" value={property.currentMortgage ? String(property.currentMortgage.termMonths) : DASH} />
          <Field label="Monthly payment" value={money(metrics.monthlyMortgagePayment)} />
        </Section>

        <Section title="Income &amp; Expenses">
          <Field label="Gross annual rent" value={money(metrics.grossAnnualRent)} />
          <Field label="Vacancy loss" value={money(metrics.vacancyLoss)} />
          <Field label="Effective gross income" value={money(metrics.egi)} />
          <Field label="Operating expenses" value={money(metrics.operatingExpensesTotal)} />
          <Field label="Net operating income" value={money(metrics.noi)} />
        </Section>

        <Section title="Key Returns">
          <Field label="Cap rate" value={pct(metrics.capRate)} />
          <Field label="Projected annual cash flow" value={money(metrics.annualCashFlow)} />
          <Field label="Projected monthly cash flow" value={money(metrics.monthlyCashFlow)} />
          <Field label="Cash-on-cash return" value={pct(metrics.cashOnCashReturn)} />
          <Field label="DSCR" value={metrics.dscr !== null ? ratio(metrics.dscr) : DASH} />
          <Field label="DSCR rating" value={metrics.dscrRating ? DSCR_RATING_LABEL[metrics.dscrRating] : DASH} />
        </Section>

        <Section title="Current Equity">
          <Field label="Current valuation" value={money(property.currentValuation)} />
          <Field label="Outstanding mortgage balance" value={money(metrics.outstandingBalance)} />
          <Field label="Current equity" value={money(metrics.currentEquity)} />
        </Section>

        <Text style={styles.footer} fixed>
          Prepared with DealStack — every figure above is computed from this property&apos;s own data, never estimated.
        </Text>

        {showWatermark && <Text style={styles.watermark}>FREE TIER — UPGRADE FOR CLEAN EXPORT</Text>}
      </Page>
    </Document>
  );
}
