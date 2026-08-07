import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/get-or-create-user";
import type { LeaseStatus, RentPaymentStatus } from "@/generated/prisma/enums";

export interface LeaseViewModel {
  id: string;
  tenantId: string;
  tenantName: string;
  tenantEmail: string | null;
  tenantPhone: string | null;
  startDate: Date;
  endDate: Date | null;
  rentAmount: number;
  depositAmount: number | null;
  rentDueDay: number;
  status: LeaseStatus;
  paymentStatus: RentPaymentStatus;
  lastRentIncreaseDate: Date | null;
  lastIncreaseWasAboveGuideline: boolean;
  lastIncreaseOverrideReason: string | null;
}

export interface UnitViewModel {
  id: string;
  label: string;
  bedrooms: number | null;
  bathrooms: number | null;
  sqft: number | null;
  activeLease: LeaseViewModel | null;
  pastLeaseCount: number;
}

/**
 * Units + their current lease/tenant for a property, scoped to the signed-in
 * user. Returns `[]` both when the property has no units yet AND when the
 * property doesn't exist or isn't this user's — the same
 * indistinguishable-on-purpose pattern as `getPropertyForCurrentUser`.
 * Pages that need to tell "no units" apart from "no such property" should
 * also call `getPropertyForCurrentUser` (it's `cache()`-deduped, so this
 * costs nothing extra).
 */
export const getRentRollForCurrentUser = cache(async (propertyId: string): Promise<UnitViewModel[]> => {
  const user = await getOrCreateUser();
  if (!user) return [];

  const units = await prisma.unit.findMany({
    where: { propertyId, property: { portfolio: { userId: user.id } } },
    orderBy: { createdAt: "asc" },
    include: {
      leases: {
        include: { tenant: true },
        orderBy: { startDate: "desc" },
      },
    },
  });

  return units.map((unit) => {
    const activeLease = unit.leases.find((lease) => lease.status === "ACTIVE") ?? null;

    return {
      id: unit.id,
      label: unit.label,
      bedrooms: unit.bedrooms,
      bathrooms: unit.bathrooms ? unit.bathrooms.toNumber() : null,
      sqft: unit.sqft,
      pastLeaseCount: unit.leases.filter((lease) => lease.status === "ENDED").length,
      activeLease: activeLease
        ? {
            id: activeLease.id,
            tenantId: activeLease.tenantId,
            tenantName: activeLease.tenant.name,
            tenantEmail: activeLease.tenant.email,
            tenantPhone: activeLease.tenant.phone,
            startDate: activeLease.startDate,
            endDate: activeLease.endDate,
            rentAmount: activeLease.rentAmount.toNumber(),
            depositAmount: activeLease.depositAmount ? activeLease.depositAmount.toNumber() : null,
            rentDueDay: activeLease.rentDueDay,
            status: activeLease.status,
            paymentStatus: activeLease.paymentStatus,
            lastRentIncreaseDate: activeLease.lastRentIncreaseDate,
            lastIncreaseWasAboveGuideline: activeLease.lastIncreaseWasAboveGuideline,
            lastIncreaseOverrideReason: activeLease.lastIncreaseOverrideReason,
          }
        : null,
    };
  });
});
