// Auth-dependent pages render at request time (Next 16 blocking route)
export const instant = false;
import { requireUser } from "@/lib/session";
import TopBar from "@/components/TopBar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  return (
    <div className="flex flex-col flex-1">
      <TopBar user={user} active="dashboard" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
        {children}
      </main>
    </div>
  );
}
