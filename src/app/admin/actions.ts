"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";

const VALID_ROLES = ["USER", "ADMIN"];
const VALID_TITLES = ["MUSIC_LEADER", "WORSHIP_DIRECTOR", "MEDIA_LEADER", "TREASURER"];

/** Promote / demote a user and optionally assign their leader title. */
export async function updateUserRole(formData: FormData) {
  await requireAdmin();

  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "USER");
  const leaderTitle = String(formData.get("leaderTitle") ?? "");

  if (!userId) return;
  if (!VALID_ROLES.includes(role)) return;

  const title =
    role === "ADMIN" && VALID_TITLES.includes(leaderTitle)
      ? leaderTitle
      : null;

  await prisma.user.update({
    where: { id: userId },
    data: { role, leaderTitle: title },
  });

  revalidatePath("/admin");
}
