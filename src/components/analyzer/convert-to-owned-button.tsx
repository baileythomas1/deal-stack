"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { convertAnalysisToProperty } from "./convert-to-property";
import type { AnalyzerFormState } from "./types";

/** PRD §3: one-click flow that carries a Deal Analyzer session into a real, owned Property record. */
export function ConvertToOwnedButton({ form }: { form: AnalyzerFormState }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      try {
        const { propertyId } = await convertAnalysisToProperty(form);
        router.push(`/properties/${propertyId}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong converting this analysis.");
      }
    });
  }

  return (
    <div className="rounded-lg border border-gold-500 bg-gold-100 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-base font-semibold text-navy-950">Bought this one?</p>
          <p className="text-xs text-navy-700">One click carries this analysis into a real Property — nothing is re-entered.</p>
        </div>
        <button
          type="button"
          onClick={handleClick}
          disabled={isPending}
          className="whitespace-nowrap rounded-md bg-navy-950 px-4 py-2 text-sm font-semibold text-navy-50 hover:bg-navy-900 disabled:opacity-50"
        >
          {isPending ? "Converting…" : "Convert to Owned Property"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs font-medium text-warning-600">{error}</p>}
    </div>
  );
}
