"use client";

import { useActionState } from "react";
import { createProCheckoutSession, type BillingActionResult } from "@/lib/billing/checkout-actions";

const initialState: BillingActionResult = { ok: true };

export function UpgradeForm() {
  const [state, formAction, isPending] = useActionState(() => createProCheckoutSession(), initialState);

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-gold-600 disabled:opacity-50"
      >
        {isPending ? "Redirecting…" : "Upgrade to Pro — $29 CAD/mo"}
      </button>
      {!state.ok && state.error && <p className="mt-2 text-xs font-medium text-warning-600">{state.error}</p>}
    </form>
  );
}
