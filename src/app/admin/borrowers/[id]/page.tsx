import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { STATUS_META, RETURN_LABELS, isOverdue, formatDate } from "@/lib/status";
import { PageTitle, Panel, KpiCard } from "@/components/ui";
import { InboxIcon, CheckIcon, AlertIcon, BoxIcon } from "@/components/icons";

export const instant = false;

export default async function BorrowerHistoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const borrower = await prisma.user.findUnique({
    where: { id },
    include: {
      requests: {
        include: {
          equipmentItems: true,
          custodyLogs: { where: { type: "RETURN" } },
        },
        orderBy: { dateFrom: "desc" },
      },
    },
  });
  if (!borrower) notFound();

  const reqs = borrower.requests;
  const returned = reqs.filter((r) => r.status === "RETURNED");
  const overdue = reqs.filter((r) => isOverdue(r));
  const withIssues = reqs.filter((r) =>
    r.custodyLogs.some((l) => l.status && l.status !== "COMPLETE_GOOD")
  );
  const rejected = reqs.filter((r) => r.status === "REJECTED").length;
  const itemsBorrowed = reqs
    .filter((r) => ["RELEASED", "RETURNED"].includes(r.status))
    .reduce((n, r) => n + r.equipmentItems.reduce((m, i) => m + i.qty, 0), 0);

  return (
    <div>
      <PageTitle
        back={{ href: "/admin/borrowers", label: "All borrowers" }}
        title={borrower.name ?? borrower.email}
        subtitle={`${borrower.email} · member since ${formatDate(borrower.createdAt)}`}
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          label="Requests"
          value={reqs.length}
          hint={`${rejected} rejected`}
          icon={<InboxIcon className="h-5 w-5" />}
        />
        <KpiCard
          label="Returned"
          value={returned.length}
          hint={`${itemsBorrowed} item(s) borrowed in total`}
          icon={<CheckIcon className="h-5 w-5" />}
          tone="success"
        />
        <KpiCard
          label="Returns with issues"
          value={withIssues.length}
          icon={<AlertIcon className="h-5 w-5" />}
          tone={withIssues.length ? "warn" : "neutral"}
        />
        <KpiCard
          label="Overdue now"
          value={overdue.length}
          icon={<BoxIcon className="h-5 w-5" />}
          tone={overdue.length ? "danger" : "neutral"}
        />
      </div>

      <Panel id="history" title="Borrowing History" badge={`${reqs.length} request(s)`}>
        {reqs.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-zinc-500">
            No borrowing requests yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  <th className="px-4 py-2.5">Reference</th>
                  <th className="px-4 py-2.5">Activity</th>
                  <th className="px-4 py-2.5">Date of use</th>
                  <th className="px-4 py-2.5">Items</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Return outcome</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {reqs.map((r) => {
                  const meta = STATUS_META[r.status] ?? STATUS_META.DRAFT;
                  const ret = r.custodyLogs[0];
                  return (
                    <tr key={r.id} className="align-top hover:bg-zinc-50">
                      <td className="px-4 py-2.5 font-medium text-zinc-900">{r.reference}</td>
                      <td className="px-4 py-2.5 text-zinc-700">
                        {r.activity}
                        <p className="text-xs text-zinc-500">{r.ministry}</p>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-zinc-600">
                        {formatDate(r.dateFrom)}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-zinc-600">
                        {r.equipmentItems.map((i) => `${i.qty}× ${i.itemName}`).join(", ")}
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
                      <td className="px-4 py-2.5 text-xs">
                        {ret?.status ? (
                          <span
                            className={
                              ret.status === "COMPLETE_GOOD"
                                ? "text-emerald-700"
                                : "font-semibold text-amber-700"
                            }
                          >
                            {RETURN_LABELS[ret.status] ?? ret.status}
                          </span>
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                        {ret?.remarks && (
                          <p className="mt-0.5 text-zinc-500">{ret.remarks}</p>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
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
