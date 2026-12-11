import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { STATUS_META, RETURN_LABELS, isOverdue, formatDate } from "@/lib/status";
import { PageTitle, Panel, KpiCard, EmptyState, th, td } from "@/components/ui";
import { InboxIcon, CheckIcon, AlertIcon, BoxIcon } from "@/components/icons";

// Shared cell padding, but top-aligned: these rows wrap to several lines.
const tdTop = `${td} align-top`;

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

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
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
          <EmptyState
            icon={<InboxIcon className="h-6 w-6" />}
            title="No borrowing requests yet"
            text="This member's requests will appear here once they submit one."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50">
                  <tr>
                    <th className={th}>Reference</th>
                    <th className={th}>Activity</th>
                    <th className={`${th} whitespace-nowrap`}>Date of use</th>
                    <th className={th}>Items</th>
                    <th className={th}>Status</th>
                    <th className={th}>Return outcome</th>
                    <th className={`${th} text-right`}>Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {reqs.map((r) => {
                    const meta = STATUS_META[r.status] ?? STATUS_META.DRAFT;
                    const ret = r.custodyLogs[0];
                    const itemList = r.equipmentItems.map((i) => `${i.qty}× ${i.itemName}`).join(", ");
                    return (
                      <tr key={r.id} className="align-top transition-colors hover:bg-zinc-50">
                        <td className={`${tdTop} whitespace-nowrap font-medium text-zinc-900`}>
                          {r.reference}
                        </td>
                        <td className={tdTop}>
                          <span className="block max-w-[16rem] truncate text-zinc-700" title={r.activity}>
                            {r.activity}
                          </span>
                          <p
                            className="max-w-[16rem] truncate text-xs text-zinc-500"
                            title={r.ministry}
                          >
                            {r.ministry}
                          </p>
                        </td>
                        <td className={`${tdTop} whitespace-nowrap text-zinc-600`}>
                          {formatDate(r.dateFrom)}
                        </td>
                        <td className={`${tdTop} max-w-[16rem] truncate text-xs text-zinc-600`} title={itemList}>
                          {itemList || "—"}
                        </td>
                        <td className={tdTop}>
                          <span
                            className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.cls}`}
                          >
                            {meta.label}
                          </span>
                          {isOverdue(r) && (
                            <span className="ml-1.5 inline-block whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                              ⚠ Overdue
                            </span>
                          )}
                        </td>
                        <td className={`${tdTop} max-w-[14rem] text-xs`}>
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
                            <p className="mt-0.5 truncate text-zinc-500" title={ret.remarks}>
                              {ret.remarks}
                            </p>
                          )}
                        </td>
                        <td className={`${tdTop} whitespace-nowrap text-right`}>
                          <Link
                            href={`/dashboard/requests/${r.id}`}
                            className="inline-flex min-h-10 items-center font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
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
            <p className="border-t border-zinc-100 px-4 py-2 text-xs text-zinc-400 md:hidden print:hidden">
              Scroll sideways to see every column →
            </p>
          </>
        )}
      </Panel>
    </div>
  );
}
