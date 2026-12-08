import { requireAdmin } from "@/lib/session";
import AppShell from "@/components/AppShell";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();
  return <AppShell user={user}>{children}</AppShell>;
}
