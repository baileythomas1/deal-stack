"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProperty } from "@/lib/properties/actions";

export function DeletePropertyButton({ propertyId, propertyAddress }: { propertyId: string; propertyAddress: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    const confirmed = confirm(
      `Delete ${propertyAddress}? This permanently removes the property and everything under it — mortgage, units, tenants, leases, and other records. This can't be undone.`
    );
    if (!confirmed) return;

    setError(null);
    startTransition(async () => {
      try {
        await deleteProperty(propertyId);
        router.push("/dashboard");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong deleting this property.");
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className="text-xs font-medium text-warning-600 hover:underline disabled:opacity-50"
      >
        {isPending ? "Deleting…" : "Delete property"}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-warning-600">
          {error}
        </p>
      )}
    </div>
  );
}
