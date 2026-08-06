"use client";

import { useMemo, useState } from "react";
import { computeAnalysis } from "./compute-analysis";
import { formatCurrency, formatPercent } from "@/lib/format";
import type { AnalyzerFormState } from "./types";

/**
 * PRD §7.3: one-variable sliders (rent, vacancy, rate, expenses) with
 * instant recalculation of cash flow and cash-on-cash, plus a "stress test"
 * preset combining a rate shock + one month vacancy + one unplanned repair
 * into a single worst-case-this-year cash flow number. Every number here
 * comes from `computeAnalysis`, which only calls into `@/lib/calc` — this
 * component just picks which adjusted inputs to feed it.
 */
export function SensitivityPanel({ form }: { form: AnalyzerFormState }) {
  const [rentDropPercent, setRentDropPercent] = useState(0); // 0 to 10, applied as -%
  const [vacancyAddPoints, setVacancyAddPoints] = useState(0); // 0 to 5 percentage points
  const [rateAddBps, setRateAddBps] = useState(0); // 0 to 150 basis points
  const [expensesAddPercent, setExpensesAddPercent] = useState(0); // 0 to 15%
  const [stressTestActive, setStressTestActive] = useState(false);

  const baseline = useMemo(() => computeAnalysis(form), [form]);

  const sensitized = useMemo(
    () =>
      computeAnalysis(form, {
        rentDeltaRate: -(rentDropPercent / 100),
        vacancyDeltaPoints: vacancyAddPoints / 100,
        rateDeltaPoints: rateAddBps / 10_000,
        expensesDeltaRate: expensesAddPercent / 100,
      }),
    [form, rentDropPercent, vacancyAddPoints, rateAddBps, expensesAddPercent]
  );

  const stressResult = useMemo(
    () =>
      computeAnalysis(form, {
        rateDeltaPoints: 0.015, // rate-renewal shock, +150bps
        oneMonthVacancyShock: true,
        oneTimeRepairCost: 5_000,
      }),
    [form]
  );

  const anySliderActive = rentDropPercent > 0 || vacancyAddPoints > 0 || rateAddBps > 0 || expensesAddPercent > 0;

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-navy-200 bg-white p-5">
        <h3 className="font-display text-lg font-semibold text-navy-950">Sensitivity Sliders</h3>
        <p className="mt-1 text-xs text-navy-500">
          Drag any slider to see the instant impact on cash flow and cash-on-cash — nothing here changes your saved
          inputs.
        </p>

        <div className="mt-4 flex flex-col gap-5">
          <Slider label="Rent" value={rentDropPercent} onChange={setRentDropPercent} min={0} max={10} unit="%" displayPrefix="−" />
          <Slider label="Vacancy" value={vacancyAddPoints} onChange={setVacancyAddPoints} min={0} max={5} unit="pp" displayPrefix="+" />
          <Slider label="Interest rate" value={rateAddBps} onChange={setRateAddBps} min={0} max={150} unit="bps" displayPrefix="+" />
          <Slider label="Expenses" value={expensesAddPercent} onChange={setExpensesAddPercent} min={0} max={15} unit="%" displayPrefix="+" />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 rounded-md bg-navy-50 p-4">
          <SensitizedMetric
            label="Cash Flow"
            baseline={formatCurrency(baseline.cashFlow)}
            adjusted={formatCurrency(sensitized.cashFlow)}
            active={anySliderActive}
            positive={sensitized.cashFlow >= 0}
          />
          <SensitizedMetric
            label="Cash-on-Cash"
            baseline={formatPercent(baseline.cashOnCash)}
            adjusted={formatPercent(sensitized.cashOnCash)}
            active={anySliderActive}
            positive={sensitized.cashOnCash >= 0}
          />
        </div>
      </section>

      <section className="rounded-lg border border-navy-200 bg-white p-5">
        <h3 className="font-display text-lg font-semibold text-navy-950">Stress Test</h3>
        <p className="mt-1 text-xs text-navy-500">
          A fixed worst-case scenario: a simultaneous rate-renewal shock (+150bps), one month of vacancy, and one
          unplanned $5,000 repair — &quot;can this deal survive a bad year?&quot;
        </p>
        <button
          type="button"
          onClick={() => setStressTestActive((v) => !v)}
          className="mt-3 rounded-md bg-navy-950 px-4 py-2 text-sm font-semibold text-navy-50 hover:bg-navy-900"
        >
          {stressTestActive ? "Hide stress test" : "Run stress test"}
        </button>

        {stressTestActive && (
          <div className="mt-4 rounded-md bg-warning-100 p-4">
            <p className="text-xs font-medium text-warning-600">Worst-case cash flow this year</p>
            <p className="font-tabular text-2xl font-semibold text-warning-600">{formatCurrency(stressResult.cashFlow)}</p>
            <p className="mt-1 text-xs text-navy-700">
              vs. baseline of {formatCurrency(baseline.cashFlow)} — a swing of{" "}
              {formatCurrency(stressResult.cashFlow - baseline.cashFlow)}.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

function Slider({
  label,
  value,
  onChange,
  min,
  max,
  unit,
  displayPrefix,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  unit: string;
  displayPrefix: string;
}) {
  const displayValue = `${value === 0 ? "0" : `${displayPrefix}${value}`}${unit}`;

  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center justify-between text-xs font-medium text-navy-700">
        {/* Visual only — the input's aria-label/aria-valuetext below carry the accessible name and value, so a stable name isn't churned on every drag. */}
        <span aria-hidden="true">{label}</span>
        <span aria-hidden="true" className="font-tabular text-navy-950">
          {displayValue}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.valueAsNumber)}
        aria-label={label}
        aria-valuetext={displayValue}
        className="w-full accent-gold-500"
      />
    </div>
  );
}

function SensitizedMetric({
  label,
  baseline,
  adjusted,
  active,
  positive,
}: {
  label: string;
  baseline: string;
  adjusted: string;
  active: boolean;
  positive: boolean;
}) {
  return (
    <div>
      <p className="text-xs text-navy-500">{label}</p>
      <p className={`font-tabular text-xl font-semibold ${positive ? "text-gold-600" : "text-warning-600"}`}>{adjusted}</p>
      {active && <p className="text-xs text-navy-500">baseline: {baseline}</p>}
    </div>
  );
}
