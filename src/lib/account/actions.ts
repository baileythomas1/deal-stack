"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/get-or-create-user";
import type { Currency, ExperienceLevel, UnitSystem } from "@/generated/prisma/enums";

export interface AccountActionResult {
  ok: boolean;
  error?: string;
}

export interface UpdatePreferencesInput {
  currency: Currency;
  unitSystem: UnitSystem;
}

const CURRENCIES: Currency[] = ["CAD", "USD"];
const UNIT_SYSTEMS: UnitSystem[] = ["IMPERIAL", "METRIC"];
const EXPERIENCE_LEVELS: ExperienceLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

export async function updatePreferences(input: UpdatePreferencesInput): Promise<AccountActionResult> {
  const user = await getOrCreateUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  if (!CURRENCIES.includes(input.currency)) return { ok: false, error: "Invalid currency." };
  if (!UNIT_SYSTEMS.includes(input.unitSystem)) return { ok: false, error: "Invalid unit system." };

  await prisma.user.update({
    where: { id: user.id },
    data: { currency: input.currency, unitSystem: input.unitSystem },
  });

  revalidatePath("/settings");
  return { ok: true };
}

export interface UpdateProfileInput {
  experienceLevel: ExperienceLevel;
}

export async function updateProfile(input: UpdateProfileInput): Promise<AccountActionResult> {
  const user = await getOrCreateUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  if (!EXPERIENCE_LEVELS.includes(input.experienceLevel)) return { ok: false, error: "Invalid experience level." };

  await prisma.user.update({
    where: { id: user.id },
    data: { experienceLevel: input.experienceLevel },
  });

  revalidatePath("/profile");
  return { ok: true };
}
