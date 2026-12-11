"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

/** Mark one notification as read (only the owner's own rows). */
export async function markNotificationRead(id: string) {
  const user = await requireUser();
  if (!id) return;
  await prisma.notification.updateMany({
    where: { id, userId: user.id },
    data: { readAt: new Date() },
  });
}

/** Mark every notification of the current user as read. */
export async function markAllNotificationsRead() {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
}
