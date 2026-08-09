"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { addUnit } from "./actions";

export function AddUnitForm({ propertyId, onDone }: { propertyId: string; onDone: () => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [sqft, setSqft] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await addUnit(propertyId, {
          label: label || "Unit",
          bedrooms: bedrooms ? Number(bedrooms) : null,
          bathrooms: bathrooms ? Number(bathrooms) : null,
          sqft: sqft ? Number(sqft) : null,
        });
        router.refresh();
        onDone();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong adding this unit.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-navy-200 bg-white p-5">
      <h2 className="font-display text-lg font-semibold text-navy-950">Add Unit</h2>
      <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-navy-700">Label</span>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Unit 1"
            className="rounded-md border border-navy-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-navy-700">Bedrooms</span>
          <input type="number" min={0} value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} className="rounded-md border border-navy-200 px-3 py-2 text-sm" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-navy-700">Bathrooms</span>
          <input
            type="number"
            min={0}
            step={0.5}
            value={bathrooms}
            onChange={(e) => setBathrooms(e.target.value)}
            className="rounded-md border border-navy-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-navy-700">Sqft</span>
          <input type="number" min={0} value={sqft} onChange={(e) => setSqft(e.target.value)} className="rounded-md border border-navy-200 px-3 py-2 text-sm" />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-warning-600">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="mt-4 rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-gold-600 disabled:opacity-50"
      >
        {isPending ? "Adding…" : "Add Unit"}
      </button>
    </form>
  );
}
