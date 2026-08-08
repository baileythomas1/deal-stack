"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/get-or-create-user";

export interface NotificationActionResult {
  ok: boolean;
  error?: string;
}

export async function markNotificationRead(id: string): Promise<NotificationActionResult> {
  const user = await getOrCreateUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  await prisma.notification.updateMany({ where: { id, userId: user.id }, data: { read: true } });

  revalidatePath("/notifications");
  return { ok: true };
}

export async function markAllNotificationsRead(): Promise<NotificationActionResult> {
  const user = await getOrCreateUser();
  if (!user) return { ok: false, error: "You must be signed in." };

  await prisma.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });

  revalidatePath("/notifications");
  return { ok: true };
}
