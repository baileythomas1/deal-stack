import Link from "next/link";
import { getOrCreateUser } from "@/lib/get-or-create-user";

export default async function DashboardPage() {
  const user = await getOrCreateUser();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-navy-50 px-6 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-navy-500">
        Dashboard
      </p>
      <h1 className="font-display text-3xl font-semibold text-navy-950">
        Welcome{user?.name ? `, ${user.name}` : ""}
      </h1>
      <p className="max-w-md text-navy-700">
        Nothing here yet — analyze your first property to see portfolio KPIs,
        alerts, and activity on this dashboard.
      </p>
      <Link
        href="/analyzer"
        className="mt-4 rounded-md bg-gold-500 px-5 py-2.5 text-sm font-semibold text-navy-950 hover:bg-gold-600"
      >
        Analyze a property
      </Link>
    </main>
  );
}
