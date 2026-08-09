"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { setGoal } from "@/lib/dashboard/goal-actions";
import type { GoalMetric } from "@/generated/prisma/enums";

const METRIC_OPTIONS: { value: GoalMetric; label: string }[] = [
  { value: "TOTAL_MONTHLY_CASH_FLOW", label: "Projected monthly cash flow" },
  { value: "TOTAL_EQUITY", label: "Total equity" },
  { value: "PROPERTY_COUNT", label: "Number of properties" },
];

export function GoalForm({ defaultMetric, defaultTargetValue, defaultTargetDate, defaultLabel }: {
  defaultMetric?: GoalMetric;
  defaultTargetValue?: number;
  defaultTargetDate?: string;
  defaultLabel?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<GoalMetric>(defaultMetric ?? "TOTAL_MONTHLY_CASH_FLOW");
  const [targetValue, setTargetValue] = useState(defaultTargetValue !== undefined ? String(defaultTargetValue) : "");
  const [targetDate, setTargetDate] = useState(defaultTargetDate ?? "");
  const [label, setLabel] = useState(defaultLabel ?? "");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await setGoal({
        metric,
        targetValue: Number(targetValue),
        targetDate: targetDate || null,
        label: label || null,
      });
      if (!result.ok) {
        setError(result.error ?? "Something went wrong setting this goal.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-navy-700">Goal metric</span>
        <select
          value={metric}
          onChange={(e) => setMetric(e.target.value as GoalMetric)}
          className="rounded-md border border-navy-200 px-3 py-2 text-sm"
        >
          {METRIC_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-navy-700">Target value</span>
        <input
          type="number"
          min={metric === "PROPERTY_COUNT" ? 1 : 0.01}
          step={metric === "PROPERTY_COUNT" ? 1 : 0.01}
          value={targetValue}
          onChange={(e) => setTargetValue(e.target.value)}
          placeholder={metric === "PROPERTY_COUNT" ? "5" : "1000"}
          className="rounded-md border border-navy-200 px-3 py-2 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-navy-700">Target date (optional)</span>
        <input
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          className="rounded-md border border-navy-200 px-3 py-2 text-sm"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-navy-700">Label (optional)</span>
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g. Retire from my day job"
          className="rounded-md border border-navy-200 px-3 py-2 text-sm"
        />
      </label>
      {error && (
        <p role="alert" className="text-xs font-medium text-warning-600">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending || !targetValue}
        className="rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-gold-600 disabled:opacity-50"
      >
        {isPending ? "Saving…" : "Set Goal"}
      </button>
    </form>
  );
}
