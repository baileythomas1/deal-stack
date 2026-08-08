import { getOrCreateUser } from "@/lib/get-or-create-user";
import { getDashboardDataForCurrentUser } from "@/lib/dashboard/get-dashboard-data";
import { computeCashFlowChartData, computeGoalProgress, computePortfolioSummary } from "@/lib/dashboard/aggregate";
import { computeDashboardAlerts } from "@/lib/dashboard/alerts";
import { computeActivityFeed } from "@/lib/dashboard/activity";
import { syncNotificationsForUser } from "@/lib/notifications/sync";
import { DashboardEmptyState } from "@/components/dashboard/empty-state";
import { PortfolioSummaryStrip } from "@/components/dashboard/portfolio-summary";
import { PropertyList } from "@/components/dashboard/property-list";
import { CashFlowChart } from "@/components/dashboard/cash-flow-chart";
import { AlertsPanel } from "@/components/dashboard/alerts-panel";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { GoalTracker } from "@/components/dashboard/goal-tracker";
import { ActivityFeed } from "@/components/dashboard/activity-feed";

export default async function DashboardPage() {
  const user = await getOrCreateUser();
  const data = await getDashboardDataForCurrentUser();

  if (!data || data.properties.length === 0) {
    return <DashboardEmptyState userName={user?.name ?? null} />;
  }

  const { properties, goal } = data;
  const summary = computePortfolioSummary(properties);
  const alerts = computeDashboardAlerts(properties);
  if (user) await syncNotificationsForUser(user.id, alerts);
  const activity = computeActivityFeed(properties);
  const chartData = computeCashFlowChartData(properties);
  const goalProgress = goal ? computeGoalProgress(goal, summary) : null;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 bg-navy-50 px-6 py-8">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-navy-500">Dashboard</p>
        <h1 className="font-display text-2xl font-semibold text-navy-950">Welcome{user?.name ? `, ${user.name}` : ""}</h1>
      </div>

      <PortfolioSummaryStrip summary={summary} />
      <PropertyList properties={properties} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <CashFlowChart
            data={chartData}
            totalMonthlyCashFlow={summary.totalMonthlyCashFlow}
            propertiesMissingCashFlowDataCount={summary.propertiesMissingCashFlowDataCount}
          />
          <AlertsPanel alerts={alerts} />
          <ActivityFeed items={activity} />
        </div>
        <div className="flex flex-col gap-6">
          <QuickActions properties={properties} />
          <GoalTracker goal={goal} goalProgress={goalProgress} />
        </div>
      </div>
    </main>
  );
}
