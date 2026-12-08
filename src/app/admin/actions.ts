"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const VALID_ROLES = ["USER", "ADMIN"];
const VALID_TITLES = ["MUSIC_LEADER", "WORSHIP_DIRECTOR", "MEDIA_LEADER", "TREASURER"];

/** Promote / demote a user and optionally assign their leader title. */
export async function updateUserRole(formData: FormData) {
  const admin = await requireAdmin();

  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "USER");
  const leaderTitle = String(formData.get("leaderTitle") ?? "");

  if (!userId || !VALID_ROLES.includes(role)) redirect("/admin/users");
  // Never lock yourself out of the admin panel
  if (userId === admin.id && role !== "ADMIN") redirect("/admin/users?error=self");

  const title = role === "ADMIN" && VALID_TITLES.includes(leaderTitle) ? leaderTitle : null;

  await prisma.$transaction([
    // Each title has one holder — take it from whoever had it before
    ...(title
      ? [
          prisma.user.updateMany({
            where: { leaderTitle: title, id: { not: userId } },
            data: { leaderTitle: null },
          }),
        ]
      : []),
    prisma.user.update({
      where: { id: userId },
      data: { role, leaderTitle: title },
    }),
  ]);

  revalidatePath("/admin", "layout");
  redirect("/admin/users?saved=1");
}

// ─── Phase 3: equipment inventory ────────────────────────────────

const EQUIP_CATEGORIES = ["MUSICAL", "TECHNICAL"];
const EQUIP_CONDITIONS = ["Good", "Fair", "Poor"];
const EQUIP_STATUS = ["AVAILABLE", "OUT", "MAINTENANCE"];

/** Add an equipment item to the inventory. */
export async function addEquipment(formData: FormData) {
  await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "TECHNICAL");
  const condition = String(formData.get("condition") ?? "Good");
  const notes = String(formData.get("notes") ?? "").trim();

  if (!name) return;

  await prisma.equipment.create({
    data: {
      name,
      category: EQUIP_CATEGORIES.includes(category) ? category : "TECHNICAL",
      condition: EQUIP_CONDITIONS.includes(condition) ? condition : "Good",
      notes: notes || null,
    },
  });

  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
}

/** Update condition / status / notes of an inventory item. */
export async function updateEquipment(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const condition = String(formData.get("condition") ?? "");
  const status = String(formData.get("status") ?? "");
  const notes = String(formData.get("notes") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();

  if (!id) return;

  await prisma.equipment.update({
    where: { id },
    data: {
      ...(name ? { name } : {}),
      ...(EQUIP_CONDITIONS.includes(condition) ? { condition } : {}),
      ...(EQUIP_STATUS.includes(status) ? { status } : {}),
      ...(formData.has("notes") ? { notes: notes || null } : {}),
    },
  });

  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
}

/** Remove an item from the inventory (only if not linked to a request). */
export async function deleteEquipment(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const linked = await prisma.requestEquipment.count({ where: { equipmentId: id } });
  if (linked > 0) {
    // Keep history intact — just mark it out of service instead
    await prisma.equipment.update({
      where: { id },
      data: { status: "MAINTENANCE" },
    });
  } else {
    await prisma.equipment.delete({ where: { id } });
  }

  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
}
