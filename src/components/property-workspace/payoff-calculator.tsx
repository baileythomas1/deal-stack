"use client";

import { useMemo, useState } from "react";
import { calculatePayoffComparison } from "@/lib/calc";
import { formatCurrency, formatMonths } from "@/lib/format";

export function PayoffCalculator({
  principal,
  interestRate,
  amortizationMonths,
}: {
  principal: number;
  interestRate: number;
  amortizationMonths: number;
}) {
  const [extra, setExtra] = useState(0);

  const result = useMemo(() => {
    if (extra <= 0) return null;
    try {
      return calculatePayoffComparison(principal, interestRate, amortizationMonths, extra);
    } catch {
      return null;
    }
  }, [principal, interestRate, amortizationMonths, extra]);

  const displayValue = formatCurrency(extra);

  return (
    <section className="rounded-lg border border-navy-200 bg-white p-5">
      <h2 className="font-display text-lg font-semibold text-navy-950">Payoff Calculator</h2>
      <p className="mt-1 text-xs text-navy-500">See how extra monthly payments shorten your amortization and cut total interest.</p>

      <div className="mt-4 flex flex-col gap-1">
        <span className="flex items-center justify-between text-xs font-medium text-navy-700">
          <span aria-hidden="true">Extra payment per month</span>
          <span aria-hidden="true" className="font-tabular text-navy-950">
            {displayValue}
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={2000}
          step={50}
          value={extra}
          onChange={(e) => setExtra(e.target.valueAsNumber)}
          aria-label="Extra payment per month"
          aria-valuetext={displayValue}
          className="w-full accent-gold-500"
        />
      </div>

      {result && (
        <div className="mt-4 grid grid-cols-2 gap-4 rounded-md bg-navy-50 p-4">
          <div>
            <p className="text-xs text-navy-500">New payoff time</p>
            <p className="font-tabular text-lg font-semibold text-gold-700">{formatMonths(result.acceleratedPayoffMonths)}</p>
            <p className="text-xs text-navy-500">{formatMonths(result.monthsSaved)} sooner</p>
          </div>
          <div>
            <p className="text-xs text-navy-500">Interest saved</p>
            <p className="font-tabular text-lg font-semibold text-gold-700">{formatCurrency(result.interestSaved)}</p>
          </div>
        </div>
      )}
    </section>
  );
}
