"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { formatCurrency } from "@/lib/format";
import type { CashFlowChartDatum } from "@/lib/dashboard/aggregate";

/**
 * Inline SVG bar chart — no charting dependency. Per the `dataviz` skill:
 * the app's fixed gold-600/warning-600 tokens pass CVD separation and
 * surface contrast but fail the chroma floor (they read as slightly
 * desaturated), so color is never the only signal here — every bar carries
 * a direct `formatCurrency` label and a fixed above/below-baseline position,
 * and "no data" bars use a hatch texture + text label rather than a color
 * alone. See src/lib/dashboard/aggregate.ts's `computeCashFlowChartData`.
 */
export function CashFlowChart({
  data,
  totalMonthlyCashFlow,
  propertiesMissingCashFlowDataCount,
}: {
  data: CashFlowChartDatum[];
  totalMonthlyCashFlow: number;
  propertiesMissingCashFlowDataCount: number;
}) {
  const router = useRouter();
  const hatchId = useId();
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  /**
   * SVG `<a>` elements are focusable and navigate on click, but — unlike
   * HTML anchors — don't reliably activate on Enter/Space across browsers
   * (SVGAElement doesn't get the same built-in keyboard-activation wiring
   * HTMLAnchorElement does). This is the explicit fallback so keyboard
   * navigation actually works, not just mouse click.
   */
  function handleBarKeyDown(href: string) {
    return (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        router.push(href);
      }
    };
  }

  const BAR_WIDTH = 22;
  const BAND_WIDTH = 64;
  const GUTTER = 32;
  const TOP_PAD = 26;
  const BOTTOM_PAD = 26;
  const PLOT_HEIGHT = 160;
  const BASELINE_Y = TOP_PAD + (PLOT_HEIGHT - TOP_PAD - BOTTOM_PAD) / 2;
  const HALF_HEIGHT = (PLOT_HEIGHT - TOP_PAD - BOTTOM_PAD) / 2;
  const NO_DATA_BAR_HEIGHT = 14;

  const definedValues = data.map((d) => d.monthlyCashFlow).filter((v): v is number => v !== null);
  const maxAbs = Math.max(1, ...definedValues.map((v) => Math.abs(v)), Math.abs(totalMonthlyCashFlow));
  const scale = HALF_HEIGHT / maxAbs;

  const width = data.length * BAND_WIDTH + GUTTER + BAND_WIDTH;

  function barGeometry(value: number) {
    const barHeight = Math.abs(value) * scale;
    const y = value >= 0 ? BASELINE_Y - barHeight : BASELINE_Y;
    return { y, height: barHeight, isPositive: value >= 0 };
  }

  return (
    <section className="rounded-lg border border-navy-200 bg-white p-5">
      <h2 className="font-display text-lg font-semibold text-navy-950">Projected Monthly Cash Flow</h2>
      <p className="mt-1 text-xs text-navy-500">
        Based on underwriting at purchase — not adjusted for current vacancies or unpaid rent.
        {propertiesMissingCashFlowDataCount > 0 &&
          ` ${propertiesMissingCashFlowDataCount} propert${propertiesMissingCashFlowDataCount === 1 ? "y has" : "ies have"} no underwriting data and ${propertiesMissingCashFlowDataCount === 1 ? "is" : "are"} excluded.`}
      </p>

      <div className="mt-4 overflow-x-auto">
        <svg
          role="img"
          aria-label="Projected monthly cash flow by property, plus the portfolio total"
          viewBox={`0 0 ${width} ${PLOT_HEIGHT}`}
          width={width}
          height={PLOT_HEIGHT}
          className="min-w-full"
        >
          <defs>
            <pattern id={hatchId} width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
              <rect width="6" height="6" fill="#ffffff" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#c3cedd" strokeWidth="2" />
            </pattern>
          </defs>

          <line x1={0} y1={BASELINE_Y} x2={width} y2={BASELINE_Y} stroke="#c3cedd" strokeWidth={1} />

          {data.map((datum, i) => {
            const x = i * BAND_WIDTH + (BAND_WIDTH - BAR_WIDTH) / 2;
            const key = datum.propertyId;
            const isHovered = hoveredKey === key;

            if (datum.monthlyCashFlow === null) {
              const y = BASELINE_Y - NO_DATA_BAR_HEIGHT;
              return (
                <a key={key} href={`/properties/${datum.propertyId}`} tabIndex={0} onKeyDown={handleBarKeyDown(`/properties/${datum.propertyId}`)}>
                  <rect
                    x={x}
                    y={y}
                    width={BAR_WIDTH}
                    height={NO_DATA_BAR_HEIGHT}
                    rx={4}
                    fill={`url(#${hatchId})`}
                    stroke="#c3cedd"
                    strokeWidth={1}
                    onMouseEnter={() => setHoveredKey(key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    onFocus={() => setHoveredKey(key)}
                    onBlur={() => setHoveredKey(null)}
                  />
                  <text x={x + BAR_WIDTH / 2} y={y - 6} textAnchor="middle" className="fill-navy-500 font-mono text-[9px]">
                    No data
                  </text>
                  <text x={x + BAR_WIDTH / 2} y={BASELINE_Y + HALF_HEIGHT + 18} textAnchor="middle" className="fill-navy-700 text-[9px]">
                    {truncateAddress(datum.address)}
                  </text>
                  {isHovered && <ChartTooltip x={x + BAR_WIDTH / 2} y={y - 18} label={datum.address} value="No underwriting data" />}
                </a>
              );
            }

            const { y, height, isPositive } = barGeometry(datum.monthlyCashFlow);
            const labelY = isPositive ? y - 6 : y + height + 12;

            return (
              <a key={key} href={`/properties/${datum.propertyId}`} tabIndex={0} onKeyDown={handleBarKeyDown(`/properties/${datum.propertyId}`)}>
                <rect
                  x={x}
                  y={y}
                  width={BAR_WIDTH}
                  height={Math.max(height, 1)}
                  rx={4}
                  fill={isPositive ? "#a9823e" : "#b3261e"}
                  opacity={isHovered ? 0.85 : 1}
                  onMouseEnter={() => setHoveredKey(key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onFocus={() => setHoveredKey(key)}
                  onBlur={() => setHoveredKey(null)}
                />
                <text x={x + BAR_WIDTH / 2} y={labelY} textAnchor="middle" className="fill-navy-700 font-mono text-[9px]">
                  {formatCurrency(datum.monthlyCashFlow)}
                </text>
                <text x={x + BAR_WIDTH / 2} y={BASELINE_Y + HALF_HEIGHT + 18} textAnchor="middle" className="fill-navy-700 text-[9px]">
                  {truncateAddress(datum.address)}
                </text>
                {isHovered && (
                  <ChartTooltip
                    x={x + BAR_WIDTH / 2}
                    y={(isPositive ? y : y + height) - 18}
                    label={datum.address}
                    value={`${formatCurrency(datum.monthlyCashFlow)}/mo`}
                  />
                )}
              </a>
            );
          })}

          {/* Portfolio total — visually separated by extra gutter + a divider so it reads as an aggregate, not another property. */}
          <line
            x1={data.length * BAND_WIDTH + GUTTER / 2}
            y1={TOP_PAD - 8}
            x2={data.length * BAND_WIDTH + GUTTER / 2}
            y2={PLOT_HEIGHT - BOTTOM_PAD + 8}
            stroke="#c3cedd"
            strokeWidth={1}
          />
          {(() => {
            const totalX = data.length * BAND_WIDTH + GUTTER + (BAND_WIDTH - BAR_WIDTH) / 2;
            const { y, height, isPositive } = barGeometry(totalMonthlyCashFlow);
            const labelY = isPositive ? y - 6 : y + height + 12;
            const isHovered = hoveredKey === "__total__";
            return (
              <g
                onMouseEnter={() => setHoveredKey("__total__")}
                onMouseLeave={() => setHoveredKey(null)}
                onFocus={() => setHoveredKey("__total__")}
                onBlur={() => setHoveredKey(null)}
                tabIndex={0}
                role="img"
                aria-label={`Portfolio total: ${formatCurrency(totalMonthlyCashFlow)} per month`}
              >
                <rect
                  x={totalX}
                  y={y}
                  width={BAR_WIDTH}
                  height={Math.max(height, 1)}
                  rx={4}
                  fill={isPositive ? "#a9823e" : "#b3261e"}
                  opacity={isHovered ? 0.85 : 1}
                />
                <text x={totalX + BAR_WIDTH / 2} y={labelY} textAnchor="middle" className="fill-navy-950 font-mono text-[9px] font-semibold">
                  {formatCurrency(totalMonthlyCashFlow)}
                </text>
                <text x={totalX + BAR_WIDTH / 2} y={BASELINE_Y + HALF_HEIGHT + 18} textAnchor="middle" className="fill-navy-950 text-[9px] font-semibold">
                  Portfolio total
                </text>
                {isHovered && (
                  <ChartTooltip
                    x={totalX + BAR_WIDTH / 2}
                    y={(isPositive ? y : y + height) - 18}
                    label="Portfolio total"
                    value={`${formatCurrency(totalMonthlyCashFlow)}/mo`}
                  />
                )}
              </g>
            );
          })()}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-navy-500">
        <LegendSwatch color="#a9823e" label="Positive" />
        <LegendSwatch color="#b3261e" label="Negative" />
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm border border-navy-200"
            style={{ backgroundImage: "repeating-linear-gradient(45deg, #c3cedd 0, #c3cedd 1px, transparent 1px, transparent 4px)" }}
          />
          No underwriting data
        </span>
      </div>

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-navy-500 hover:text-navy-700">View as table</summary>
        <table className="mt-2 w-full text-left text-sm">
          <thead>
            <tr className="border-b border-navy-200 text-xs text-navy-500">
              <th className="py-1.5 font-medium">Property</th>
              <th className="py-1.5 font-medium">Projected monthly cash flow</th>
            </tr>
          </thead>
          <tbody>
            {data.map((datum) => (
              <tr key={datum.propertyId} className="border-b border-navy-200/60">
                <td className="py-1.5 text-navy-950">{datum.address}</td>
                <td className="py-1.5 text-navy-950">{datum.monthlyCashFlow === null ? "No underwriting data" : formatCurrency(datum.monthlyCashFlow)}</td>
              </tr>
            ))}
            <tr>
              <td className="py-1.5 font-semibold text-navy-950">Portfolio total</td>
              <td className="py-1.5 font-semibold text-navy-950">{formatCurrency(totalMonthlyCashFlow)}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </section>
  );
}

function LegendSwatch({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

function ChartTooltip({ x, y, label, value }: { x: number; y: number; label: string; value: string }) {
  return (
    <foreignObject x={x - 60} y={y - 34} width={120} height={34} className="overflow-visible">
      <div className="pointer-events-none rounded-md border border-navy-200 bg-white px-2 py-1 text-center text-[10px] shadow-sm">
        <p className="truncate font-medium text-navy-950">{value}</p>
        <p className="truncate text-navy-500">{label}</p>
      </div>
    </foreignObject>
  );
}

function truncateAddress(address: string): string {
  return address.length > 12 ? `${address.slice(0, 11)}…` : address;
}
