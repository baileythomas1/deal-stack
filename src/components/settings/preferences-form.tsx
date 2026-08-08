"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { updatePreferences } from "@/lib/account/actions";
import type { Currency, UnitSystem } from "@/generated/prisma/enums";

const CURRENCY_OPTIONS: { value: Currency; label: string }[] = [
  { value: "CAD", label: "Canadian Dollar (CAD)" },
  { value: "USD", label: "US Dollar (USD)" },
];

const UNIT_SYSTEM_OPTIONS: { value: UnitSystem; label: string }[] = [
  { value: "IMPERIAL", label: "Imperial (sq ft)" },
  { value: "METRIC", label: "Metric (sq m)" },
];

export function PreferencesForm({
  defaultCurrency,
  defaultUnitSystem,
}: {
  defaultCurrency: Currency;
  defaultUnitSystem: UnitSystem;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(defaultUnitSystem);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await updatePreferences({ currency, unitSystem });
      if (!result.ok) {
        setError(result.error ?? "Something went wrong saving your preferences.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-navy-700">Currency</span>
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value as Currency)}
          className="rounded-md border border-navy-200 px-3 py-2 text-sm"
        >
          {CURRENCY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-navy-700">Unit system</span>
        <select
          value={unitSystem}
          onChange={(e) => setUnitSystem(e.target.value as UnitSystem)}
          className="rounded-md border border-navy-200 px-3 py-2 text-sm"
        >
          {UNIT_SYSTEM_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {error && <p className="text-xs font-medium text-warning-600">{error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="self-start rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-gold-600 disabled:opacity-50"
      >
        {isPending ? "Saving…" : "Save preferences"}
      </button>
    </form>
  );
}
