"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/get-or-create-user";
import { getOrCreateDefaultPortfolio } from "@/lib/properties/get-or-create-portfolio";
import type { GoalMetric } from "@/generated/prisma/enums";

export interface SetGoalInput {
  metric: GoalMetric;
  targetValue: number;
  /** yyyy-mm-dd, from a date input. */
  targetDate?: string | null;
  label?: string | null;
}

export interface SetGoalResult {
  ok: boolean;
  error?: string;
}

/** One goal per portfolio — `prisma.goal.upsert` on the `@@unique([portfolioId])` constraint, so resubmitting updates the same row rather than racing a manual find-then-create/update. */
export async function setGoal(input: SetGoalInput): Promise<SetGoalResult> {
  const user = await getOrCreateUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  if (!Number.isFinite(input.targetValue) || input.targetValue <= 0) {
    return { ok: false, error: "Target value must be greater than 0." };
  }
  if (input.metric === "PROPERTY_COUNT" && !Number.isInteger(input.targetValue)) {
    return { ok: false, error: "Property count target must be a whole number." };
  }

  const targetDate = input.targetDate ? new Date(input.targetDate) : null;
  if (targetDate && Number.isNaN(targetDate.getTime())) {
    return { ok: false, error: "Invalid target date." };
  }

  const portfolio = await getOrCreateDefaultPortfolio(user.id);

  await prisma.goal.upsert({
    where: { portfolioId: portfolio.id },
    create: {
      portfolioId: portfolio.id,
      metric: input.metric,
      targetValue: input.targetValue,
      targetDate,
      label: input.label?.trim() || null,
    },
    update: {
      metric: input.metric,
      targetValue: input.targetValue,
      targetDate,
      label: input.label?.trim() || null,
    },
  });

  revalidatePath("/dashboard");
  return { ok: true };
}
