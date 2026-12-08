import Link from "next/link";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { STATUS_META, isOverdue, formatDate } from "@/lib/status";
import { PageTitle, Panel, StatCard, greeting } from "@/components/ui";

export const instant = false;

export default async function DashboardPage() {
  const user = await requireUser();

  const [myRequests, activeCount, pendingSig] = await Promise.all([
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
    prisma.borrowRequest.count({
      where: { submittedById: user.id, status: "PENDING_BORROWER_SIGNATURE" },
    }),
  ]);

  const total = myRequests.length;
  const firstName = user.name?.split(" ")[0] ?? "there";

  const cards = [
    <StatCard
      key="requests"
      title="My Requests"
      href="#my-requests"
      cta="View list"
      items={[
        { text: `${activeCount} active borrow(s)` },
        { text: `${total} total request(s)` },
        { text: `${pendingSig} awaiting your signature`, warn: pendingSig > 0 },
      ]}
    />,
    <StatCard
      key="new"
      title="New Request"
      href="/dashboard/requests/new"
      items={[
        { text: "Create a borrowing agreement" },
        { text: "Equipment list + e-signature" },
        { text: "Approval chain tracked automatically" },
      ]}
    />,
            ...(user.role === "ADMIN"
      ? [
          <StatCard
            key="admin"
            title="Administration"
            href="/admin"
            items={[
              { text: "Approve pending requests" },
              { text: "Manage users and roles" },
              { text: "Custody log & inventory" },
            ]}
          />,
        ]
      : []),
  ];

  return (
    <div>
      <PageTitle title="Dashboard" subtitle={greeting(firstName)} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards}
      </div>

      <Panel
        id="my-requests"
        title="My Requests"
        badge={`${total} total`}
      >
        {total === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-zinc-500">
            You have no borrowing requests yet.{" "}
            <Link
              href="/dashboard/requests/new"
              className="font-semibold text-success hover:underline"
            >
              Create your first request →
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  <th className="px-4 py-2.5">Reference</th>
                  <th className="px-4 py-2.5">Activity</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {myRequests.map((r) => {
                  const meta = STATUS_META[r.status] ?? {
                    label: r.status,
                    cls: "bg-zinc-100 text-zinc-700",
                  };
                  return (
                    <tr key={r.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-2.5 font-medium text-zinc-900">
                        {r.reference}
                      </td>
                      <td className="px-4 py-2.5 text-zinc-700">{r.activity}</td>
                      <td className="px-4 py-2.5 text-zinc-600">
                        {formatDate(r.dateFrom)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.cls}`}
                        >
                          {meta.label}
                        </span>
                        {isOverdue(r) && (
                          <span className="ml-1.5 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                            ⚠ Overdue
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Link
                          href={`/dashboard/requests/${r.id}`}
                          className="font-semibold text-brand hover:underline"
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
