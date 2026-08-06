"use client";

import { useMemo, useState } from "react";
import { computeAnalysis } from "./compute-analysis";
import { ConvertToOwnedButton } from "./convert-to-owned-button";
import { DealAnalyzerForm } from "./deal-analyzer-form";
import { ResultsPanel } from "./results-panel";
import { SensitivityPanel } from "./sensitivity-panel";
import { defaultFormState } from "./types";

export function DealAnalyzer() {
  const [form, setForm] = useState(defaultFormState);
  const result = useMemo(() => computeAnalysis(form), [form]);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-10 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-navy-500">Deal Analyzer</p>
          <h1 className="font-display text-3xl font-semibold text-navy-950">Analyze a property</h1>
          <p className="mt-1 text-sm text-navy-700">Every number on the right shows its formula — nothing here is a black box.</p>
        </div>
        <DealAnalyzerForm form={form} setForm={setForm} />
      </div>

      <div className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
        <ConvertToOwnedButton form={form} />
        <ResultsPanel result={result} form={form} />
        <SensitivityPanel form={form} />
      </div>
    </div>
  );
}
