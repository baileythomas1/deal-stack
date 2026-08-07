import type { GoalProgress } from "@/lib/dashboard/aggregate";
import type { DashboardGoalViewModel } from "@/lib/dashboard/get-dashboard-data";
import { formatCurrency, formatDate } from "@/lib/format";
import { GoalForm } from "./goal-form";

const METRIC_LABEL: Record<DashboardGoalViewModel["metric"], string> = {
  TOTAL_MONTHLY_CASH_FLOW: "Projected monthly cash flow",
  TOTAL_EQUITY: "Total equity",
  PROPERTY_COUNT: "Properties owned",
};

function formatMetricValue(metric: DashboardGoalViewModel["metric"], value: number): string {
  if (metric === "PROPERTY_COUNT") return String(Math.round(value));
  return formatCurrency(value);
}

export function GoalTracker({ goal, goalProgress }: { goal: DashboardGoalViewModel | null; goalProgress: GoalProgress | null }) {
  if (!goal || !goalProgress) {
    return (
      <section className="rounded-lg border border-navy-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy-950">Goal</h2>
        <p className="mt-1 text-xs text-navy-500">Set a portfolio-level target to track your progress.</p>
        <div className="mt-3">
          <GoalForm />
        </div>
      </section>
    );
  }

  const fillPercent = Math.round(goalProgress.progressFraction * 100);

  return (
    <section className="rounded-lg border border-navy-200 bg-white p-5">
      <h2 className="font-display text-lg font-semibold text-navy-950">Goal</h2>
      <p className="mt-1 text-sm text-navy-700">{goal.label || METRIC_LABEL[goal.metric]}</p>

      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-navy-50">
        <div
          className={`h-full rounded-full ${goalProgress.isComplete ? "bg-gold-600" : "bg-gold-500"}`}
          style={{ width: `${fillPercent}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-navy-500">
        {formatMetricValue(goal.metric, goalProgress.currentValue)} of {formatMetricValue(goal.metric, goalProgress.targetValue)}
        {" · "}
        {fillPercent}%{goalProgress.isComplete ? " — goal reached" : ""}
        {goal.targetDate ? ` · by ${formatDate(goal.targetDate)}` : ""}
      </p>

      <details className="mt-4">
        <summary className="cursor-pointer text-xs font-medium text-navy-500 hover:text-navy-700">Edit goal</summary>
        <div className="mt-3">
          <GoalForm
            defaultMetric={goal.metric}
            defaultTargetValue={goal.targetValue}
            defaultTargetDate={goal.targetDate ? goal.targetDate.toISOString().slice(0, 10) : undefined}
            defaultLabel={goal.label ?? undefined}
          />
        </div>
      </details>
    </section>
  );
}
