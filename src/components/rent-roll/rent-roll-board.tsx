"use client";

import { useState } from "react";
import type { UnitViewModel } from "@/lib/properties/get-rent-roll";
import { AddUnitForm } from "./add-unit-form";
import { UnitCard } from "./unit-card";

export function RentRollBoard({ propertyId, units }: { propertyId: string; units: UnitViewModel[] }) {
  const [showAddUnit, setShowAddUnit] = useState(units.length === 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-navy-500">Rent Roll</p>
          <h1 className="font-display text-2xl font-semibold text-navy-950">Units &amp; Tenants</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAddUnit((v) => !v)}
          className="rounded-md bg-navy-950 px-4 py-2 text-sm font-semibold text-navy-50 hover:bg-navy-900"
        >
          {showAddUnit ? "Cancel" : "+ Add Unit"}
        </button>
      </div>

      {showAddUnit && <AddUnitForm propertyId={propertyId} onDone={() => setShowAddUnit(false)} />}

      {units.length === 0 && !showAddUnit ? (
        <p className="rounded-lg border border-navy-200 bg-white p-6 text-center text-sm text-navy-500">
          No units yet — add one to start tracking tenants and leases.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {units.map((unit) => (
            <UnitCard key={unit.id} propertyId={propertyId} unit={unit} />
          ))}
        </div>
      )}
    </div>
  );
}
