"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/get-or-create-user";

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

export interface UpdatePropertyDetailsInput {
  address: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  sqft?: number | null;
  yearBuilt?: number | null;
}

export interface UpdatePropertyDetailsResult {
  ok: boolean;
  error?: string;
}

export async function updatePropertyDetails(
  propertyId: string,
  input: UpdatePropertyDetailsInput
): Promise<UpdatePropertyDetailsResult> {
  const user = await requireUser();
  await assertPropertyOwnership(propertyId, user.id);

  const address = input.address.trim();
  if (!address) return { ok: false, error: "Address can't be empty." };

  await prisma.property.update({
    where: { id: propertyId },
    data: {
      address,
      bedrooms: input.bedrooms ?? null,
      bathrooms: input.bathrooms ?? null,
      sqft: input.sqft ?? null,
      yearBuilt: input.yearBuilt ?? null,
    },
  });

  revalidatePath(`/properties/${propertyId}`);
  return { ok: true };
}

/** Cascade-deletes the property's mortgage, units, tenants, leases, and every other child record — see the `onDelete: Cascade` relations in schema.prisma. */
export async function deleteProperty(propertyId: string): Promise<void> {
  const user = await requireUser();
  await assertPropertyOwnership(propertyId, user.id);

  await prisma.property.delete({ where: { id: propertyId } });

  revalidatePath("/dashboard");
}
