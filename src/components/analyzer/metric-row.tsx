import type { MetricKey } from "./methodology";
import { METHODOLOGY } from "./methodology";

export type MetricTone = "default" | "positive" | "negative";

const TONE_CLASSES: Record<MetricTone, string> = {
  default: "text-navy-950",
  positive: "text-gold-700",
  negative: "text-warning-600",
};

/**
 * Renders one §7.2 metric with a plain-language label, its formatted value,
 * and the formula/source that produced it — always visible, not tucked
 * behind a hover tooltip. This is PRD §3's methodology-visible principle:
 * "show calculation methodology inline... never hide the math behind a
 * black box."
 */
export function MetricRow({
  metricKey,
  value,
  tone = "default",
}: {
  metricKey: MetricKey;
  value: string;
  tone?: MetricTone;
}) {
  const { label, formula, source } = METHODOLOGY[metricKey];

  return (
    <div className="flex flex-col gap-1 border-b border-navy-200 py-3 last:border-b-0">
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-sm text-navy-700">{label}</span>
        <span className={`font-tabular text-lg font-medium ${TONE_CLASSES[tone]}`}>{value}</span>
      </div>
      <p className="text-xs leading-snug text-navy-500">
        {formula}
        {source ? <span className="italic"> — {source}</span> : null}
      </p>
    </div>
  );
}
