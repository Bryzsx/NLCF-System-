import Link from "next/link";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { STATUS_META, formatDate, formatTime } from "@/lib/status";

export const instant = false;

export default async function DashboardPage() {
  const user = await requireUser();

  const [myRequests, activeCount] = await Promise.all([
    prisma.borrowRequest.findMany({
      where: { submittedById: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.borrowRequest.count({
      where: {
        submittedById: user.id,
        status: { notIn: ["RETURNED", "REJECTED", "CANCELLED", "DRAFT"] },
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">
            Welcome, {user.name?.split(" ")[0] ?? "there"} 👋
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Request and track Worship Ministry equipment here.
          </p>
        </div>
        <Link
          href="/dashboard/requests/new"
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500"
        >
          + New Request
        </Link>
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
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Awaiting your signature</p>
          <p className="mt-1 text-3xl font-semibold text-zinc-900">
            {
              myRequests.filter((r) => r.status === "PENDING_BORROWER_SIGNATURE")
                .length
            }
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
            No borrowing requests yet.{" "}
            <Link
              href="/dashboard/requests/new"
              className="font-medium text-indigo-600 hover:underline"
            >
              Create your first request
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {myRequests.map((r) => {
              const meta = STATUS_META[r.status] ?? {
                label: r.status,
                cls: "bg-zinc-100 text-zinc-700",
              };
              return (
                <li key={r.id}>
                  <Link
                    href={`/dashboard/requests/${r.id}`}
                    className="flex items-center justify-between px-5 py-3 transition-colors hover:bg-zinc-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-900">
                        {r.reference} — {r.activity}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {r.ministry} · {formatDate(r.dateFrom)}
                        {r.setupTime ? ` · setup ${formatTime(r.setupTime)}` : ""}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${meta.cls}`}
                    >
                      {meta.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
