"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/get-or-create-user";
import {
  calculateMaxGuidelineRent,
  getOntarioRentIncreaseGuideline,
  isRentIncreaseAboveGuideline,
  isRentIncreaseTimingValid,
  nextEligibleRentIncreaseDate,
} from "@/lib/calc";
import type { RentPaymentStatus } from "@/generated/prisma/enums";

async function requireUser() {
  const user = await getOrCreateUser();
  if (!user) throw new Error("You must be signed in.");
  return user;
}

async function assertPropertyOwnership(propertyId: string, userId: string) {
  const property = await prisma.property.findFirst({
    where: { id: propertyId, portfolio: { userId } },
    select: { id: true },
  });
  if (!property) throw new Error("Property not found.");
}

export interface AddUnitInput {
  label: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  sqft?: number | null;
}

export async function addUnit(propertyId: string, input: AddUnitInput): Promise<void> {
  const user = await requireUser();
  await assertPropertyOwnership(propertyId, user.id);

  await prisma.unit.create({
    data: {
      propertyId,
      label: input.label.trim() || "Unit",
      bedrooms: input.bedrooms ?? null,
      bathrooms: input.bathrooms ?? null,
      sqft: input.sqft ?? null,
    },
  });

  revalidatePath(`/properties/${propertyId}/rent-roll`);
}

export interface AddTenantAndLeaseInput {
  tenantName: string;
  tenantEmail?: string;
  tenantPhone?: string;
  startDate: string;
  rentAmount: number;
  depositAmount?: number;
  rentDueDay: number;
}

/** PRD §13 rule: a Unit cannot have two overlapping active Leases — enforced here by rejecting a new active lease while one already exists. */
export async function addTenantAndLease(propertyId: string, unitId: string, input: AddTenantAndLeaseInput): Promise<void> {
  const user = await requireUser();
  await assertPropertyOwnership(propertyId, user.id);

  const unit = await prisma.unit.findFirst({ where: { id: unitId, propertyId } });
  if (!unit) throw new Error("Unit not found.");

  const existingActive = await prisma.lease.findFirst({ where: { unitId, status: "ACTIVE" } });
  if (existingActive) {
    throw new Error("This unit already has an active lease — end it before adding a new one.");
  }

  const startDate = new Date(input.startDate);
  if (Number.isNaN(startDate.getTime())) throw new Error("Invalid start date.");

  if (!input.tenantName.trim()) throw new Error("Tenant name is required.");
  if (input.rentAmount <= 0) throw new Error("Rent amount must be greater than $0.");
  if (input.rentDueDay < 1 || input.rentDueDay > 31) throw new Error("Rent due day must be between 1 and 31.");

  await prisma.tenant.create({
    data: {
      unitId,
      name: input.tenantName.trim(),
      email: input.tenantEmail?.trim() || null,
      phone: input.tenantPhone?.trim() || null,
      leases: {
        create: {
          unitId,
          startDate,
          rentAmount: input.rentAmount,
          depositAmount: input.depositAmount ?? null,
          rentDueDay: input.rentDueDay,
          status: "ACTIVE",
          paymentStatus: "UNPAID",
        },
      },
    },
  });

  revalidatePath(`/properties/${propertyId}/rent-roll`);
}

export async function endLease(propertyId: string, leaseId: string): Promise<void> {
  const user = await requireUser();
  await assertPropertyOwnership(propertyId, user.id);

  const lease = await prisma.lease.findFirst({ where: { id: leaseId, unit: { propertyId } } });
  if (!lease) throw new Error("Lease not found.");

  await prisma.lease.update({
    where: { id: leaseId },
    data: { status: "ENDED", endDate: lease.endDate ?? new Date() },
  });

  revalidatePath(`/properties/${propertyId}/rent-roll`);
}

export async function updatePaymentStatus(propertyId: string, leaseId: string, status: RentPaymentStatus): Promise<void> {
  const user = await requireUser();
  await assertPropertyOwnership(propertyId, user.id);

  const lease = await prisma.lease.findFirst({ where: { id: leaseId, unit: { propertyId } } });
  if (!lease) throw new Error("Lease not found.");

  await prisma.lease.update({ where: { id: leaseId }, data: { paymentStatus: status } });

  revalidatePath(`/properties/${propertyId}/rent-roll`);
}

export interface RecordRentIncreaseInput {
  newRentAmount: number;
  effectiveDate: string;
  overrideReason?: string;
}

export interface RecordRentIncreaseResult {
  ok: boolean;
  error?: string;
}

/**
 * PRD §13: rent increases are validated against the Ontario guideline % —
 * an above-guideline increase requires an explicit override + reason.
 * Re-validates everything server-side (never trusts the client's own
 * pre-submit check) since this gates a real compliance rule, not just UX.
 */
export async function recordRentIncrease(
  propertyId: string,
  leaseId: string,
  input: RecordRentIncreaseInput
): Promise<RecordRentIncreaseResult> {
  const user = await requireUser();
  await assertPropertyOwnership(propertyId, user.id);

  const lease = await prisma.lease.findFirst({ where: { id: leaseId, unit: { propertyId } } });
  if (!lease) return { ok: false, error: "Lease not found." };
  if (lease.status !== "ACTIVE") return { ok: false, error: "This lease isn't active." };

  const effectiveDate = new Date(input.effectiveDate);
  if (Number.isNaN(effectiveDate.getTime())) return { ok: false, error: "Invalid effective date." };

  const currentRent = lease.rentAmount.toNumber();
  if (input.newRentAmount <= currentRent) {
    return { ok: false, error: "The new rent must be higher than the current rent." };
  }

  const lastIncreaseOrStart = lease.lastRentIncreaseDate ?? lease.startDate;
  if (!isRentIncreaseTimingValid(lastIncreaseOrStart, effectiveDate)) {
    return {
      ok: false,
      error: `Rent can only be increased once every 12 months. Next eligible date: ${nextEligibleRentIncreaseDate(lastIncreaseOrStart).toDateString()}.`,
    };
  }

  const { rate: guidelineRate, year, isFallback } = getOntarioRentIncreaseGuideline(effectiveDate.getFullYear());
  const aboveGuideline = isRentIncreaseAboveGuideline(currentRent, input.newRentAmount, guidelineRate);

  if (aboveGuideline && !input.overrideReason?.trim()) {
    const maxAllowed = calculateMaxGuidelineRent(currentRent, guidelineRate);
    return {
      ok: false,
      error: `This exceeds the Ontario guideline of ${(guidelineRate * 100).toFixed(1)}%${
        isFallback ? ` (${year} rate — verify the current year's posting)` : ""
      }. Maximum without an override is $${maxAllowed.toFixed(2)}. Check the override box and give a reason to proceed anyway.`,
    };
  }

  await prisma.lease.update({
    where: { id: leaseId },
    data: {
      rentAmount: input.newRentAmount,
      lastRentIncreaseDate: effectiveDate,
      lastIncreaseWasAboveGuideline: aboveGuideline,
      lastIncreaseOverrideReason: aboveGuideline ? (input.overrideReason?.trim() ?? null) : null,
    },
  });

  revalidatePath(`/properties/${propertyId}/rent-roll`);
  return { ok: true };
}
