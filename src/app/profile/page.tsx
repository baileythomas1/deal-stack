import { getOrCreateUser } from "@/lib/get-or-create-user";
import { getDashboardDataForCurrentUser } from "@/lib/dashboard/get-dashboard-data";
import { computeGoalProgress, computePortfolioSummary } from "@/lib/dashboard/aggregate";
import { GoalTracker } from "@/components/dashboard/goal-tracker";
import { ExperienceLevelForm } from "@/components/profile/experience-level-form";

export default async function ProfilePage() {
  const user = await getOrCreateUser();
  const data = await getDashboardDataForCurrentUser();

  const summary = data ? computePortfolioSummary(data.properties) : null;
  const goalProgress = data?.goal && summary ? computeGoalProgress(data.goal, summary) : null;

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <p className="font-mono text-xs uppercase tracking-widest text-navy-500">Profile</p>
      <h1 className="font-display text-2xl font-semibold text-navy-950">Profile{user?.name ? `, ${user.name}` : ""}</h1>

      <section className="mt-6 rounded-lg border border-navy-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy-950">Experience</h2>
        <p className="mt-1 text-xs text-navy-500">Tell us where you&apos;re at so we can tailor guidance for you.</p>
        <div className="mt-3">
          <ExperienceLevelForm defaultExperienceLevel={user?.experienceLevel ?? "BEGINNER"} />
        </div>
      </section>

      <div className="mt-6">
        <GoalTracker goal={data?.goal ?? null} goalProgress={goalProgress} />
      </div>
    </div>
  );
}
