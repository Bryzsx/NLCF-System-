// Auth-dependent pages render at request time (Next 16 blocking route)
export const instant = false;
import { requireAdmin } from "@/lib/session";
import TopBar from "@/components/TopBar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();
  return (
    <div className="flex flex-col flex-1">
      <TopBar user={user} active="admin" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        {children}
      </main>
    </div>
  );
}
