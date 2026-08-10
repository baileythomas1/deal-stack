"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { updatePropertyDetails } from "@/lib/properties/actions";

export function EditPropertyForm({
  propertyId,
  defaultAddress,
  defaultBedrooms,
  defaultBathrooms,
  defaultSqft,
  defaultYearBuilt,
}: {
  propertyId: string;
  defaultAddress: string;
  defaultBedrooms: number | null;
  defaultBathrooms: number | null;
  defaultSqft: number | null;
  defaultYearBuilt: number | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [address, setAddress] = useState(defaultAddress);
  const [bedrooms, setBedrooms] = useState(defaultBedrooms !== null ? String(defaultBedrooms) : "");
  const [bathrooms, setBathrooms] = useState(defaultBathrooms !== null ? String(defaultBathrooms) : "");
  const [sqft, setSqft] = useState(defaultSqft !== null ? String(defaultSqft) : "");
  const [yearBuilt, setYearBuilt] = useState(defaultYearBuilt !== null ? String(defaultYearBuilt) : "");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await updatePropertyDetails(propertyId, {
        address,
        bedrooms: bedrooms ? Number(bedrooms) : null,
        bathrooms: bathrooms ? Number(bathrooms) : null,
        sqft: sqft ? Number(sqft) : null,
        yearBuilt: yearBuilt ? Number(yearBuilt) : null,
      });
      if (!result.ok) {
        setError(result.error ?? "Something went wrong saving these details.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-navy-700">Address</span>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="rounded-md border border-navy-200 px-3 py-2 text-sm"
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-navy-700">Bedrooms</span>
          <input
            type="number"
            min={0}
            value={bedrooms}
            onChange={(e) => setBedrooms(e.target.value)}
            className="rounded-md border border-navy-200 px-3 py-2 text-sm"
          />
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
          <span className="text-xs font-medium text-navy-700">Square footage</span>
          <input
            type="number"
            min={0}
            value={sqft}
            onChange={(e) => setSqft(e.target.value)}
            className="rounded-md border border-navy-200 px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-navy-700">Year built</span>
          <input
            type="number"
            value={yearBuilt}
            onChange={(e) => setYearBuilt(e.target.value)}
            className="rounded-md border border-navy-200 px-3 py-2 text-sm"
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-warning-600">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending || !address.trim()}
        className="self-start rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-gold-600 disabled:opacity-50"
      >
        {isPending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
