// Auth-dependent pages render at request time (Next 16 blocking route)
export const instant = false;
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: "Draft", cls: "bg-zinc-100 text-zinc-700" },
  PENDING_BORROWER_SIGNATURE: {
    label: "Waiting for your signature",
    cls: "bg-amber-100 text-amber-800",
  },
  PENDING_MUSIC_APPROVAL: {
    label: "Music Leader review",
    cls: "bg-blue-100 text-blue-800",
  },
  PENDING_DIRECTOR_APPROVAL: {
    label: "Director review",
    cls: "bg-indigo-100 text-indigo-800",
  },
  APPROVED: { label: "Approved", cls: "bg-emerald-100 text-emerald-800" },
  RELEASED: { label: "Equipment out", cls: "bg-cyan-100 text-cyan-800" },
  RETURNED: { label: "Returned", cls: "bg-emerald-100 text-emerald-800" },
  REJECTED: { label: "Rejected", cls: "bg-red-100 text-red-800" },
  CANCELLED: { label: "Cancelled", cls: "bg-zinc-100 text-zinc-500" },
};

export default async function DashboardPage() {
  const user = await requireUser();

  const [myRequests, activeCount] = await Promise.all([
    prisma.borrowRequest.findMany({
      where: { submittedById: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.borrowRequest.count({
      where: {
        submittedById: user.id,
        status: {
          notIn: ["RETURNED", "REJECTED", "CANCELLED", "DRAFT"],
        },
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">
          Welcome, {user.name?.split(" ")[0] ?? "there"} 👋
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Request and track Worship Ministry equipment here.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Active borrows</p>
          <p className="mt-1 text-3xl font-semibold text-zinc-900">
            {activeCount}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Total requests</p>
          <p className="mt-1 text-3xl font-semibold text-zinc-900">
            {myRequests.length}
          </p>
        </div>
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-5">
          <p className="text-sm text-zinc-500">New request</p>
          <p className="mt-2 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white opacity-70">
            + Create request
            <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] uppercase">
              Phase 2
            </span>
          </p>
        </div>
      </div>

      {/* My requests */}
      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-zinc-900">My Requests</h2>
        </div>
        {myRequests.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-zinc-500">
            No borrowing requests yet. The request form will be available in
            Phase 2.
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {myRequests.map((r) => {
              const status = STATUS_LABELS[r.status] ?? {
                label: r.status,
                cls: "bg-zinc-100 text-zinc-700",
              };
              return (
                <li
                  key={r.id}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-zinc-900">
                      {r.reference} — {r.activity}
                    </p>
                    <p className="text-xs text-zinc-500">{r.ministry}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${status.cls}`}
                  >
                    {status.label}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
