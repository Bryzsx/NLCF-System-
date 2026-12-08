import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { io } from "next/cache";

/** Current signed-in user from the database, or null. */
export async function getCurrentUser() {
  // Session lookup is per-request (and Auth.js uses crypto internally):
  // keep it out of the prerendered shell under Cache Components.
  await io();
  const session = await auth();
  if (!session?.user?.id) return null;
  return prisma.user.findUnique({ where: { id: session.user.id } });
}

/** Require a signed-in user — redirects to /login otherwise. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Require an admin — signed-in non-admins are sent to their dashboard. */
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}
