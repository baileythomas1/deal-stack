export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 bg-navy-50 px-6 py-24 text-center dark:bg-navy-950">
      <div className="flex flex-col gap-4">
        <p className="font-mono text-xs uppercase tracking-widest text-navy-500">
          Brand system preview
        </p>
        <h1 className="font-display text-5xl font-semibold tracking-tight text-navy-950 dark:text-navy-50">
          DealStack
        </h1>
        <p className="max-w-md font-sans text-lg text-navy-700 dark:text-navy-200">
          The operating system for Canadian real estate investors.
        </p>
      </div>

      <div className="flex items-center gap-6 rounded-lg border border-navy-200 bg-white px-6 py-4 dark:border-navy-700 dark:bg-navy-900">
        <span className="text-sm text-navy-500">Sample cash flow</span>
        <span className="font-tabular text-2xl font-medium text-gold-600 dark:text-gold-500">
          $1,234.56
        </span>
        <span className="font-tabular text-sm font-medium text-warning-600">
          -$182.10
        </span>
      </div>
    </main>
  );
}
