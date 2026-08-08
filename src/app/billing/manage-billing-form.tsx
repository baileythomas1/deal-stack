"use client";

import { useActionState } from "react";
import { createBillingPortalSession, type BillingActionResult } from "@/lib/billing/checkout-actions";

const initialState: BillingActionResult = { ok: true };

export function ManageBillingForm() {
  const [state, formAction, isPending] = useActionState(() => createBillingPortalSession(), initialState);

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={isPending}
        className="rounded-md border border-navy-200 px-4 py-2 text-sm font-medium text-navy-700 hover:border-gold-500 hover:text-gold-600 disabled:opacity-50"
      >
        {isPending ? "Opening…" : "Manage billing"}
      </button>
      {!state.ok && state.error && <p className="mt-2 text-xs font-medium text-warning-600">{state.error}</p>}
    </form>
  );
}
