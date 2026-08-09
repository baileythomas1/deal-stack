"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { addTenantAndLease } from "./actions";

export function TenantLeaseForm({ propertyId, unitId, onDone }: { propertyId: string; unitId: string; onDone: () => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [tenantName, setTenantName] = useState("");
  const [tenantEmail, setTenantEmail] = useState("");
  const [tenantPhone, setTenantPhone] = useState("");
  const [startDate, setStartDate] = useState("");
  const [rentAmount, setRentAmount] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [rentDueDay, setRentDueDay] = useState("1");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await addTenantAndLease(propertyId, unitId, {
          tenantName,
          tenantEmail: tenantEmail || undefined,
          tenantPhone: tenantPhone || undefined,
          startDate,
          rentAmount: Number(rentAmount),
          depositAmount: depositAmount ? Number(depositAmount) : undefined,
          rentDueDay: Number(rentDueDay),
        });
        router.refresh();
        onDone();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong adding this tenant.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 rounded-md border border-navy-200 bg-navy-50 p-4">
      <p className="text-xs font-semibold text-navy-700">Add Tenant &amp; Lease</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Tenant name" value={tenantName} onChange={setTenantName} required />
        <Field label="Email" value={tenantEmail} onChange={setTenantEmail} type="email" />
        <Field label="Phone" value={tenantPhone} onChange={setTenantPhone} type="tel" />
        <Field label="Lease start date" value={startDate} onChange={setStartDate} type="date" required />
        <Field label="Monthly rent" value={rentAmount} onChange={setRentAmount} type="number" required />
        <Field label="Deposit" value={depositAmount} onChange={setDepositAmount} type="number" />
        <Field label="Rent due day" value={rentDueDay} onChange={setRentDueDay} type="number" />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-warning-600">
          {error}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-gold-600 disabled:opacity-50"
        >
          {isPending ? "Saving…" : "Add Tenant & Lease"}
        </button>
        <button type="button" onClick={onDone} className="rounded-md px-4 py-2 text-sm font-medium text-navy-500 hover:text-navy-700">
          Cancel
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-navy-700">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-navy-200 bg-white px-3 py-2 text-sm"
      />
    </label>
  );
}
