export function EmptyStateTab({ label, description }: { label: string; description: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-navy-500">{label}</p>
      <h2 className="font-display text-2xl font-semibold text-navy-950">Coming soon</h2>
      <p className="max-w-md text-sm text-navy-700">{description}</p>
    </div>
  );
}
