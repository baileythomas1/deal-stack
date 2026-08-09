"use client";

import { type FormEvent, useMemo, useState, useTransition } from "react";
import {
  calculateMaxGuidelineRent,
  getOntarioRentIncreaseGuideline,
  isRentIncreaseAboveGuideline,
  isRentIncreaseTimingValid,
  nextEligibleRentIncreaseDate,
} from "@/lib/calc";
import { formatCurrency, formatDate } from "@/lib/format";
import type { LeaseViewModel } from "@/lib/properties/get-rent-roll";
import { recordRentIncrease } from "./actions";

/**
 * PRD §13: rent increase entries are validated against the Ontario
 * guideline % — an above-guideline increase requires an explicit override
 * + reason. This does the same check client-side (via the same @/lib/calc
 * functions the server action re-validates with) purely for instant
 * feedback; the server action is the actual gate, since it re-checks
 * everything itself rather than trusting this component's state.
 */
export function RentIncreaseForm({ propertyId, lease, onDone }: { propertyId: string; lease: LeaseViewModel; onDone: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [newRentAmount, setNewRentAmount] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [overrideChecked, setOverrideChecked] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");

  const lastIncreaseOrStart = lease.lastRentIncreaseDate ?? lease.startDate;
  const proposedRent = Number(newRentAmount) || 0;
  const proposedDate = useMemo(() => (effectiveDate ? new Date(effectiveDate) : null), [effectiveDate]);

  const validation = useMemo(() => {
    if (proposedRent <= 0 || !proposedDate || Number.isNaN(proposedDate.getTime())) return null;

    const timingValid = isRentIncreaseTimingValid(lastIncreaseOrStart, proposedDate);
    const guideline = getOntarioRentIncreaseGuideline(proposedDate.getFullYear());
    const aboveGuideline = isRentIncreaseAboveGuideline(lease.rentAmount, proposedRent, guideline.rate);
    const maxAllowed = calculateMaxGuidelineRent(lease.rentAmount, guideline.rate);

    return { timingValid, guideline, aboveGuideline, maxAllowed };
  }, [proposedRent, proposedDate, lastIncreaseOrStart, lease.rentAmount]);

  const timingBlocked = validation !== null && !validation.timingValid;
  const needsOverride = validation !== null && validation.timingValid && validation.aboveGuideline;
  const canSubmit =
    proposedRent > lease.rentAmount &&
    proposedDate !== null &&
    !timingBlocked &&
    (!needsOverride || (overrideChecked && overrideReason.trim().length > 0));

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);
    startTransition(async () => {
      const result = await recordRentIncrease(propertyId, lease.id, {
        newRentAmount: proposedRent,
        effectiveDate,
        overrideReason: needsOverride ? overrideReason : undefined,
      });
      if (result.ok) {
        onDone();
      } else {
        setServerError(result.error ?? "Something went wrong recording this increase.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-md border border-navy-200 bg-navy-50 p-4">
      <p className="text-xs font-semibold text-navy-700">Record Rent Increase</p>
      <p className="mt-1 text-xs text-navy-500">Current rent: {formatCurrency(lease.rentAmount)}/mo</p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-navy-700">New rent amount</span>
          <input
            type="number"
            min={0}
            value={newRentAmount}
            onChange={(e) => setNewRentAmount(e.target.value)}
            className="rounded-md border border-navy-200 bg-white px-3 py-2 text-sm"
            required
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-navy-700">Effective date</span>
          <input
            type="date"
            value={effectiveDate}
            onChange={(e) => setEffectiveDate(e.target.value)}
            className="rounded-md border border-navy-200 bg-white px-3 py-2 text-sm"
            required
          />
        </label>
      </div>

      {timingBlocked && (
        <p role="alert" className="mt-3 rounded-md bg-warning-100 p-3 text-xs font-medium text-warning-600">
          Rent can only be increased once every 12 months. Next eligible date:{" "}
          {formatDate(nextEligibleRentIncreaseDate(lastIncreaseOrStart))}. This can&apos;t be overridden.
        </p>
      )}

      {needsOverride && !timingBlocked && validation && (
        <div className="mt-3 rounded-md bg-warning-100 p-3">
          <p role="alert" className="text-xs font-medium text-warning-600">
            This exceeds the Ontario guideline of {(validation.guideline.rate * 100).toFixed(1)}%
            {validation.guideline.isFallback ? ` (${validation.guideline.year} rate — verify the current year's posting)` : ""}. Maximum
            without an override: {formatCurrency(validation.maxAllowed)}.
          </p>
          <label className="mt-2 flex items-center gap-2 text-xs font-medium text-navy-700">
            <input
              type="checkbox"
              checked={overrideChecked}
              onChange={(e) => setOverrideChecked(e.target.checked)}
              className="h-4 w-4 accent-warning-600"
            />
            I confirm this above-guideline increase is legally justified
          </label>
          {overrideChecked && (
            <label className="mt-2 flex flex-col gap-1">
              <span className="text-xs font-medium text-navy-700">Reason (required)</span>
              <textarea
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="e.g. LTB-approved capital improvement, AGI order #..."
                rows={2}
                className="rounded-md border border-navy-200 bg-white px-3 py-2 text-sm"
              />
            </label>
          )}
        </div>
      )}

      {serverError && (
        <p role="alert" className="mt-3 text-xs font-medium text-warning-600">
          {serverError}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="submit"
          disabled={!canSubmit || isPending}
          className="rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-gold-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Saving…" : "Confirm Increase"}
        </button>
        <button type="button" onClick={onDone} className="rounded-md px-4 py-2 text-sm font-medium text-navy-500 hover:text-navy-700">
          Cancel
        </button>
      </div>
    </form>
  );
}
