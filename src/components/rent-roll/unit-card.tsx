"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatCurrency, formatDate } from "@/lib/format";
import type { UnitViewModel } from "@/lib/properties/get-rent-roll";
import type { RentPaymentStatus } from "@/generated/prisma/enums";
import { endLease, updatePaymentStatus } from "./actions";
import { RentIncreaseForm } from "./rent-increase-form";
import { TenantLeaseForm } from "./tenant-lease-form";

const PAYMENT_STATUS_STYLES: Record<RentPaymentStatus, string> = {
  PAID: "bg-gold-100 text-gold-700",
  LATE: "bg-warning-600 text-white",
  UNPAID: "border border-warning-600 text-warning-600",
};

export function UnitCard({ propertyId, unit }: { propertyId: string; unit: UnitViewModel }) {
  const router = useRouter();
  const [showTenantForm, setShowTenantForm] = useState(false);
  const [showIncreaseForm, setShowIncreaseForm] = useState(false);
  const [isPending, startTransition] = useTransition();

  const lease = unit.activeLease;

  function handleEndLease() {
    if (!lease) return;
    if (!confirm(`End ${lease.tenantName}'s lease on ${unit.label}?`)) return;
    startTransition(async () => {
      await endLease(propertyId, lease.id);
      router.refresh();
    });
  }

  function handlePaymentStatusChange(status: RentPaymentStatus) {
    if (!lease) return;
    startTransition(async () => {
      await updatePaymentStatus(propertyId, lease.id, status);
      router.refresh();
    });
  }

  return (
    <div className="rounded-lg border border-navy-200 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-semibold text-navy-950">{unit.label}</h3>
        <p className="text-xs text-navy-500">
          {[
            unit.bedrooms !== null ? `${unit.bedrooms} bed` : null,
            unit.bathrooms !== null ? `${unit.bathrooms} bath` : null,
            unit.sqft !== null ? `${unit.sqft} sqft` : null,
          ]
            .filter(Boolean)
            .join(" · ") || "No details"}
        </p>
      </div>

      {lease ? (
        <div className="mt-3 flex flex-col gap-3">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
            <Fact label="Tenant" value={lease.tenantName} />
            <Fact label="Lease term" value={`${formatDate(lease.startDate)} → ${lease.endDate ? formatDate(lease.endDate) : "ongoing"}`} />
            <Fact label="Rent" value={`${formatCurrency(lease.rentAmount)}/mo`} />
            <Fact label="Due day" value={`Day ${lease.rentDueDay}`} />
            <Fact label="Last increase" value={lease.lastRentIncreaseDate ? formatDate(lease.lastRentIncreaseDate) : "None yet"} />
          </dl>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-navy-500">Payment status:</span>
            {(["PAID", "LATE", "UNPAID"] as const).map((status) => (
              <button
                key={status}
                type="button"
                disabled={isPending}
                onClick={() => handlePaymentStatusChange(status)}
                className={`rounded px-2 py-0.5 text-xs font-semibold ${
                  lease.paymentStatus === status ? PAYMENT_STATUS_STYLES[status] : "border border-navy-200 text-navy-500"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => setShowIncreaseForm((v) => !v)} className="text-xs font-medium text-gold-700 hover:underline">
              {showIncreaseForm ? "Cancel increase" : "Record Rent Increase"}
            </button>
            <button type="button" onClick={handleEndLease} disabled={isPending} className="text-xs font-medium text-warning-600 hover:underline">
              End Lease
            </button>
          </div>

          {showIncreaseForm && (
            <RentIncreaseForm
              propertyId={propertyId}
              lease={lease}
              onDone={() => {
                setShowIncreaseForm(false);
                router.refresh();
              }}
            />
          )}
        </div>
      ) : (
        <div className="mt-3">
          {showTenantForm ? (
            <TenantLeaseForm propertyId={propertyId} unitId={unit.id} onDone={() => setShowTenantForm(false)} />
          ) : (
            <button
              type="button"
              onClick={() => setShowTenantForm(true)}
              className="rounded-md border border-navy-200 px-3 py-1.5 text-xs font-medium text-navy-700 hover:border-gold-500 hover:text-gold-700"
            >
              + Add Tenant &amp; Lease
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-navy-500">{label}</dt>
      <dd className="font-medium text-navy-950">{value}</dd>
    </div>
  );
}
